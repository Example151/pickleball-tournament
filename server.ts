import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import cors from "cors";

const db = new Database("pickleball.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS tournaments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT,
    location TEXT,
    rules TEXT
  );

  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tournament_id INTEGER,
    name TEXT NOT NULL,
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id)
  );
`);

// Check if matches table needs migration (old schema had player1_id)
const tableInfo = db.prepare("PRAGMA table_info(matches)").all() as any[];
if (tableInfo.length > 0 && tableInfo.some(col => col.name === 'player1_id')) {
  db.exec("DROP TABLE matches");
}

db.exec(`
  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tournament_id INTEGER,
    player1a_id INTEGER,
    player1b_id INTEGER,
    player2a_id INTEGER,
    player2b_id INTEGER,
    score1 INTEGER DEFAULT 0,
    score2 INTEGER DEFAULT 0,
    status INTEGER DEFAULT 0, -- 0: pending, 1: completed
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id),
    FOREIGN KEY (player1a_id) REFERENCES players(id),
    FOREIGN KEY (player1b_id) REFERENCES players(id),
    FOREIGN KEY (player2a_id) REFERENCES players(id),
    FOREIGN KEY (player2b_id) REFERENCES players(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get("/api/tournaments", (req, res) => {
    const rows = db.prepare("SELECT * FROM tournaments ORDER BY id DESC").all();
    res.json(rows);
  });

  app.post("/api/tournaments", (req, res) => {
    const { name, date, location, rules } = req.body;
    const info = db.prepare("INSERT INTO tournaments (name, date, location, rules) VALUES (?, ?, ?, ?)").run(name, date, location, rules);
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/tournaments/:id", (req, res) => {
    const tournament = db.prepare("SELECT * FROM tournaments WHERE id = ?").get(req.params.id);
    if (!tournament) return res.status(404).json({ error: "Not found" });
    
    const players = db.prepare("SELECT * FROM players WHERE tournament_id = ?").all(req.params.id);
    const matches = db.prepare(`
      SELECT m.*, 
             p1a.name as player1a_name, p1b.name as player1b_name,
             p2a.name as player2a_name, p2b.name as player2b_name 
      FROM matches m
      JOIN players p1a ON m.player1a_id = p1a.id
      JOIN players p1b ON m.player1b_id = p1b.id
      JOIN players p2a ON m.player2a_id = p2a.id
      JOIN players p2b ON m.player2b_id = p2b.id
      WHERE m.tournament_id = ?
    `).all(req.params.id);
    
    res.json({ ...(tournament as any), players, matches });
  });

  app.put("/api/tournaments/:id", (req, res) => {
    const { name, date, location, rules } = req.body;
    db.prepare("UPDATE tournaments SET name = ?, date = ?, location = ?, rules = ? WHERE id = ?")
      .run(name, date, location, rules, req.params.id);
    res.json({ success: true });
  });

  app.post("/api/tournaments/:id/players", (req, res) => {
    const { names } = req.body; // Array of names
    const tournamentId = req.params.id;
    
    const insert = db.prepare("INSERT INTO players (tournament_id, name) VALUES (?, ?)");
    const insertMany = db.transaction((names) => {
      for (const name of names) insert.run(tournamentId, name.trim());
    });
    
    insertMany(names);
    res.json({ success: true });
  });

  app.post("/api/tournaments/:id/schedule", (req, res) => {
    const tournamentId = req.params.id;
    const rounds = parseInt(req.body.rounds) || 1;
    const players = db.prepare("SELECT id FROM players WHERE tournament_id = ?").all(tournamentId) as { id: number }[];
    
    if (players.length < 4) return res.status(400).json({ error: "Cần ít nhất 4 cầu thủ để đánh đôi (2v2)" });

    // Clear existing matches
    db.prepare("DELETE FROM matches WHERE tournament_id = ?").run(tournamentId);

    const playerIds = players.map(p => p.id);
    // Shuffle once at the beginning
    for (let i = playerIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [playerIds[i], playerIds[j]] = [playerIds[j], playerIds[i]];
    }

    const matchesPerRound = Math.floor(playerIds.length / 4);
    const totalMatchesCount = rounds * matchesPerRound;
    const finalMatches: [number, number, number, number][] = [];

    let currentIndex = 0;
    for (let m = 0; m < totalMatchesCount; m++) {
      const matchPlayers: number[] = [];
      for (let p = 0; p < 4; p++) {
        matchPlayers.push(playerIds[currentIndex % playerIds.length]);
        currentIndex++;
      }
      // Shuffle the 4 players within the match to randomize teams
      for (let i = 3; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [matchPlayers[i], matchPlayers[j]] = [matchPlayers[j], matchPlayers[i]];
      }
      finalMatches.push([matchPlayers[0], matchPlayers[1], matchPlayers[2], matchPlayers[3]]);
    }

    const insert = db.prepare("INSERT INTO matches (tournament_id, player1a_id, player1b_id, player2a_id, player2b_id) VALUES (?, ?, ?, ?, ?)");
    const insertMany = db.transaction((matches) => {
      for (const [p1a, p1b, p2a, p2b] of matches) {
        insert.run(tournamentId, p1a, p1b, p2a, p2b);
      }
    });
    
    insertMany(finalMatches);
    res.json({ success: true, count: finalMatches.length });
  });

  app.put("/api/matches/:id", (req, res) => {
    const { score1, score2, status } = req.body;
    db.prepare("UPDATE matches SET score1 = ?, score2 = ?, status = ? WHERE id = ?").run(score1, score2, status, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/tournaments/:id/standings", (req, res) => {
    const tournamentId = req.params.id;
    const players = db.prepare("SELECT * FROM players WHERE tournament_id = ?").all(tournamentId) as any[];
    const matches = db.prepare("SELECT * FROM matches WHERE tournament_id = ? AND status = 1").all(tournamentId) as any[];

    const standings = players.map(p => ({
      id: p.id,
      name: p.name,
      played: 0,
      won: 0,
      lost: 0,
      points: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      diff: 0
    }));

    const playerMap = new Map(standings.map(s => [s.id, s]));

    matches.forEach(m => {
      const p1a = playerMap.get(m.player1a_id);
      const p1b = playerMap.get(m.player1b_id);
      const p2a = playerMap.get(m.player2a_id);
      const p2b = playerMap.get(m.player2b_id);

      const team1 = [p1a, p1b].filter(Boolean);
      const team2 = [p2a, p2b].filter(Boolean);

      team1.forEach(p => {
        p.played++;
        p.pointsFor += m.score1;
        p.pointsAgainst += m.score2;
        if (m.score1 > m.score2) {
          p.won++;
          p.points += 1;
        } else if (m.score2 > m.score1) {
          p.lost++;
        }
      });

      team2.forEach(p => {
        p.played++;
        p.pointsFor += m.score2;
        p.pointsAgainst += m.score1;
        if (m.score2 > m.score1) {
          p.won++;
          p.points += 1;
        } else if (m.score1 > m.score2) {
          p.lost++;
        }
      });
    });

    standings.forEach(s => {
      s.diff = s.pointsFor - s.pointsAgainst;
    });

    // Sort by points, then point diff
    standings.sort((a, b) => b.points - a.points || b.diff - a.diff);

    res.json(standings);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
