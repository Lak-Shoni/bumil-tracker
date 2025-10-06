import express from "express";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import cors from "cors";

const app = express();
app.use(express.json());
app.use(cors());

// Koneksi ke database SQLite
const db = await open({
  filename: "./db.sqlite",
  driver: sqlite3.Database,
});

// Buat tabel awal kalau belum ada
await db.exec(`
  CREATE TABLE IF NOT EXISTS bumil (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    poin INTEGER DEFAULT 0
  )
`);

await db.exec(`
  CREATE TABLE IF NOT EXISTS checkin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bumil_id INTEGER,
    tanggal TEXT,
    makan_pagi INTEGER DEFAULT 0,
    makan_siang INTEGER DEFAULT 0,
    makan_malam INTEGER DEFAULT 0,
    FOREIGN KEY(bumil_id) REFERENCES bumil(id)
  )
`);

// Tambah bumil baru
app.post("/bumil", async (req, res) => {
  const { nama } = req.body;
  await db.run("INSERT INTO bumil (nama) VALUES (?)", [nama]);
  res.json({ message: "Bumil ditambahkan" });
});

// Ambil semua bumil
app.get("/bumil", async (req, res) => {
  const data = await db.all("SELECT * FROM bumil");
  res.json(data);
});

// Check-in makan
app.post("/checkin", async (req, res) => {
  const { bumil_id, jenis_makan } = req.body;
  const tanggal = new Date().toISOString().split("T")[0];
  const poinPerMakan = 10;

  let hariIni = await db.get(
    "SELECT * FROM checkin WHERE bumil_id = ? AND tanggal = ?",
    [bumil_id, tanggal]
  );

  if (!hariIni) {
    await db.run(
      "INSERT INTO checkin (bumil_id, tanggal) VALUES (?, ?)",
      [bumil_id, tanggal]
    );
    hariIni = await db.get(
      "SELECT * FROM checkin WHERE bumil_id = ? AND tanggal = ?",
      [bumil_id, tanggal]
    );
  }

  await db.run(`UPDATE checkin SET ${jenis_makan} = 1 WHERE id = ?`, [
    hariIni.id,
  ]);

  await db.run(
    "UPDATE bumil SET poin = poin + ? WHERE id = ?",
    [poinPerMakan, bumil_id]
  );

  res.json({ message: `Check-in ${jenis_makan} berhasil`, poin: poinPerMakan });
});

// Ambil poin per bumil
app.get("/poin/:id", async (req, res) => {
  const data = await db.get("SELECT poin FROM bumil WHERE id = ?", [
    req.params.id,
  ]);
  res.json(data);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server jalan di port ${PORT}`));
