// scripts/insertDailyPuzzle.js
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// ---------------------
// ENV VARIABLES
// ---------------------
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error("❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE in .env");
  process.exit(1);
}

// Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

// ---------------------
// PUZZLE GENERATION LOGIC
// ---------------------

const ops = ["+", "-", "*", "+", "-", "*", "/"];

function generateGrid(size) {
  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      if ((r + c) % 2 === 0) {
        row.push({ type: "num", value: Math.floor(Math.random() * 9) + 1 });
      } else {
        row.push({ type: "op", value: ops[Math.floor(Math.random() * ops.length)] });
      }
    }
    grid.push(row);
  }
  return grid;
}

function randomPath(size) {
  let r = 0, c = 0;
  const path = [{ row: 0, col: 0 }];

  while (r < size - 1 || c < size - 1) {
    const moves = [];
    if (r < size - 1) moves.push({ row: r + 1, col: c });
    if (c < size - 1) moves.push({ row: r, col: c + 1 });

    const pick = moves[Math.floor(Math.random() * moves.length)];
    r = pick.row;
    c = pick.col;
    path.push({ row: r, col: c });
  }
  return path;
}

function evaluatePath(path, grid) {
  let res = null;
  let op = null;

  for (const step of path) {
    const cell = grid[step.row][step.col];
    if (cell.type === "num") {
      if (res === null) res = cell.value;
      else if (op === "+") res += cell.value;
      else if (op === "-") res -= cell.value;
      else if (op === "*") res *= cell.value;
      else if (op === "/") res /= cell.value;
    } else {
      op = cell.value;
    }
  }

  return res;
}

function generateDailyPuzzle() {
  const size = Math.floor(Math.random() * 3) + 6; // 6–8

  let attempts = 0;
  while (attempts < 200) {
    const grid = generateGrid(size);
    const path = randomPath(size);
    const value = evaluatePath(path, grid);

    if (Number.isInteger(value)) {
      return { size, grid, target: value };
    }

    attempts++;
  }

  throw new Error("Failed to generate a valid puzzle for the date");
}

// ---------------------
// GENERATE PUZZLES FOR ALL DAYS OF THIS MONTH
// ---------------------

async function insertMonthlyPuzzles() {
  const now = new Date();

  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const totalDays = lastDay.getDate();

  console.log(`📅 Generating puzzles for ${year}-${month + 1} (${totalDays} days)`);

  const rows = [];

  for (let day = 1; day <= totalDays; day++) {
    const dateStr = new Date(year, month, day).toISOString().slice(0, 10);

    console.log(`➡ Generating puzzle for ${dateStr}...`);
    const puzzle = generateDailyPuzzle();

    rows.push({
      date: dateStr,
      puzzle
    });
  }

  console.log("📨 Uploading all puzzles to Supabase…");

  const { error } = await supabase.from("daily_puzzle").upsert(rows, {
    onConflict: "date"
  });

  if (error) {
    console.error("❌ Error inserting puzzles:", error);
    process.exit(1);
  }

  console.log(`✅ Successfully inserted ${rows.length} puzzles for the month.`);
}

insertMonthlyPuzzles();
