export interface Tournament {
  id: number;
  name: string;
  date: string;
  location: string;
  rules: string;
}

export interface Player {
  id: number;
  tournament_id: number;
  name: string;
}

export interface Match {
  id: number;
  tournament_id: number;
  player1a_id: number;
  player1b_id: number;
  player2a_id: number;
  player2b_id: number;
  player1a_name?: string;
  player1b_name?: string;
  player2a_name?: string;
  player2b_name?: string;
  score1: number;
  score2: number;
  status: number; // 0: pending, 1: completed
}

export interface Standing {
  id: number;
  name: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  pointsFor: number;
  pointsAgainst: number;
  diff: number;
}
