import Database from "better-sqlite3";
const db = new Database("pickleball.db");
const count = db.prepare("SELECT COUNT(*) as count FROM tournaments").get();
console.log("Tournaments count:", count);
const rows = db.prepare("SELECT * FROM tournaments").all();
console.log("Tournaments rows:", rows);
