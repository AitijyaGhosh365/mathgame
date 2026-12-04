// components/DailyMode.jsx
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const CELL_SIZE = 44;

export default function DailyMode() {
  const [size, setSize] = useState(null);
  const [grid, setGrid] = useState(null);
  const [target, setTarget] = useState(null);

  const [path, setPath] = useState([{ row: 0, col: 0 }]);
  const [isDrawing, setIsDrawing] = useState(false);

  // -------------------------
  // Timer States (ms)
  // -------------------------
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0); // ms
  const [timerRunning, setTimerRunning] = useState(false);
  const [startTimestamp, setStartTimestamp] = useState(null);
  const [savedTime, setSavedTime] = useState(null);

  const last = () => path[path.length - 1];
  const finalReached =
    size &&
    last().row === size - 1 &&
    last().col === size - 1;

  // -------------------------
  // High precision timer
  // -------------------------
  useEffect(() => {
    let frame;

    function update() {
      if (!timerRunning) return;

      const now = performance.now();
      setTime(now - startTimestamp);

      frame = requestAnimationFrame(update);
    }

    if (timerRunning) {
      frame = requestAnimationFrame(update);
    }

    return () => cancelAnimationFrame(frame);
  }, [timerRunning, startTimestamp]);

  // -------------------------
  // Fetch Daily Puzzle (with localStorage cache)
  // -------------------------
  useEffect(() => {
    async function loadDaily() {
      const today = new Date().toISOString().slice(0, 10);

      // Load stored puzzle if exists
      const saved = localStorage.getItem("dailyPuzzle");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.date === today) {
          setSize(parsed.puzzle.size);
          setGrid(parsed.puzzle.grid);
          setTarget(parsed.puzzle.target);
        }
      }

      // Load stored completion time if exists
      const storedTime = localStorage.getItem("dailyTime");
      if (storedTime) {
        const parsedT = JSON.parse(storedTime);
        if (parsedT.date === today) {
          setSavedTime(parsedT.time);
          setStarted(true);
          setTimerRunning(false);
        }
      }

      // If already fetched puzzle today, do not fetch again
      if (saved && JSON.parse(saved).date === today) return;

      // Fetch from Supabase first time today
      const { data, error } = await supabase
        .from("daily_puzzle")
        .select("puzzle")
        .eq("date", today)
        .single();

      if (error || !data) {
        console.error("Daily puzzle not found!", error);
        return;
      }

      const p = data.puzzle;
      setSize(p.size);
      setGrid(p.grid);
      setTarget(p.target);

      localStorage.setItem(
        "dailyPuzzle",
        JSON.stringify({ date: today, puzzle: data.puzzle })
      );
    }

    loadDaily();
  }, []);

  // -------------------------
  // Evaluate path EXACTLY like UnlimitedMode
  // -------------------------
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

  const center = (r, c) => ({
    x: c * CELL_SIZE + CELL_SIZE / 2,
    y: r * CELL_SIZE + CELL_SIZE / 2
  });

  const adjacent = (a, b) =>
    Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;

  // -------------------------
  // Path Drawing - FIXED FOR MOBILE
  // -------------------------
  function handleDown(r, c) {
    if (!started) return;
    // Bounds check
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    if (path.length === 1 && (r !== 0 || c !== 0)) return;

    if (finalReached) {
      const i = path.findIndex(p => p.row === r && p.col === c);
      if (i !== -1) setPath(path.slice(0, i + 1));
      return;
    }

    const pos = { row: r, col: c };
    const i = path.findIndex(p => p.row === r && p.col === c);

    if (i !== -1) {
      setPath(path.slice(0, i + 1));
      setIsDrawing(true);
    } else if (adjacent(last(), pos)) {
      setPath([...path, pos]);
      setIsDrawing(true);
    }
  }

  function handleEnter(r, c) {
    if (!isDrawing || !started) return;
    // Bounds check to prevent crashes
    if (r < 0 || r >= size || c < 0 || c >= size) return;

    const pos = { row: r, col: c };
    const i = path.findIndex(p => p.row === r && p.col === c);

    if (i !== -1) setPath(path.slice(0, i + 1));
    else if (adjacent(last(), pos)) setPath([...path, pos]);
  }

  function handleUp() {
    setIsDrawing(false);
  }

  function handleTouchMove(e) {
    if (!isDrawing || !started) return;
    e.preventDefault(); // Prevent scrolling

    const touch = e.touches[0];
    const gridWrapper = e.currentTarget;
    const rect = gridWrapper.getBoundingClientRect();

    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const col = Math.floor(x / CELL_SIZE);
    const row = Math.floor(y / CELL_SIZE);

    handleEnter(row, col);
  }

  // -------------------------
  // Final check + stop timer + SAVE TIME
  // -------------------------
  useEffect(() => {
    if (!grid || !size) return;

    const value = evaluatePath(path, grid);
    const isCorrect = Number(value.toFixed(2)) === target;

    const reachedEnd =
      path[path.length - 1].row === size - 1 &&
      path[path.length - 1].col === size - 1;

    const oldStyle = document.getElementById("daily-style");

    // ❗ REMOVE COLORS IF NOT AT FINAL CELL
    if (!reachedEnd) {
      if (oldStyle) oldStyle.remove();
      return;
    }

    // At final → apply color
    if (oldStyle) oldStyle.remove();

    const style = document.createElement("style");
    style.id = "daily-style";

    style.innerHTML = `
      .cell.active {
        background: ${isCorrect ? "#75ff75ff" : "#fa5757ff"} !important;
      }
      .connecting-lines {
        stroke: ${isCorrect ? "#75ff75ff" : "#fa5757ff"} !important;
      }
    `;

    document.head.appendChild(style);

    if (isCorrect) {
      setTimerRunning(false);
      const finalSec = Number((time / 1000).toFixed(3));

      // Do NOT save again if a saved time already exists
      if (savedTime !== null) return;

      localStorage.setItem(
        "dailyTime",
        JSON.stringify({
          date: new Date().toISOString().slice(0, 10),
          time: finalSec
        })
      );

      setSavedTime(finalSec);
    }
  }, [path, grid, size, target, time, savedTime]);

  useEffect(() => {
    // Remove any old overrides
    const oldStyle = document.getElementById("daily-style");
    if (oldStyle) oldStyle.remove();

    // Add reset style to restore orange
    const reset = document.createElement("style");
    reset.id = "daily-reset-style";

    reset.innerHTML = `
      .cell.active {
        background: #FFAC3A !important;
      }
      .connecting-lines {
        stroke: #FFAC3A !important;
      }
    `;

    document.head.appendChild(reset);

    return () => {
      // Remove on unmount
      const rs = document.getElementById("daily-reset-style");
      if (rs) rs.remove();
    };
  }, []);

  // -------------------------
  // LOADING
  // -------------------------
  if (!grid || !size) {
    return (
      <div style={{ color: "white", marginTop: "40px", textAlign: "center" }}>
        Loading Today's Daily Puzzle...
      </div>
    );
  }

  // -------------------------
  // UI
  // -------------------------
  return (
    <div className="app" onMouseUp={handleUp} onMouseLeave={handleUp}>

      {/* START OVERLAY */}
      {!started && !savedTime && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "rgba(0,0,0,0.7)",
            padding: "20px 40px",
            borderRadius: "10px",
            color: "white",
            fontSize: "30px",
            cursor: "pointer",
            zIndex: 10
          }}
          onClick={() => {
            const now = performance.now();
            setStarted(true);
            setStartTimestamp(now);
            setTimerRunning(true);
          }}
        >
          START
        </div>
      )}

      {/* TARGET */}
      <div className="text-center">
        <span style={{ color: "#fff", fontSize: "75px" }}>{target}</span>
      </div>

      {/* GRID (blur when not started) */}
      <div
        className="grid-sum-container"
        style={{
          filter: started ? "none" : "blur(5px)",
          pointerEvents: started ? "auto" : "none"
        }}
      >
        <div
          className="grid-wrapper"
          style={{
            width: size * CELL_SIZE,
            height: size * CELL_SIZE,
            touchAction: "none"
          }}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleUp}
        >
          {/* LINES */}
          <svg width={size * CELL_SIZE} height={size * CELL_SIZE} className="path-svg">
            {path.map((p, i) =>
              i > 0 ? (
                <line
                  key={i}
                  x1={center(path[i - 1].row, path[i - 1].col).x}
                  y1={center(path[i - 1].row, path[i - 1].col).y}
                  x2={center(p.row, p.col).x}
                  y2={center(p.row, p.col).y}
                  className="connecting-lines"
                />
              ) : null
            )}
          </svg>
            
          {/* GRID */}
          <div
            className="grid-container"
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${size}, ${CELL_SIZE}px)`,
              gridTemplateRows: `repeat(${size}, ${CELL_SIZE}px)`
            }}
          >
            {grid.map((row, r) =>
              row.map((cell, c) => {
                const active = path.some(p => p.row === r && p.col === c);

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`cell ${
                      active ||
                      (r === 0 && c === 0) ||
                      (r === size - 1 && c === size - 1)
                        ? "active"
                        : ""
                    }`}
                    onMouseDown={() => handleDown(r, c)}
                    onMouseEnter={() => handleEnter(r, c)}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      handleDown(r, c);
                    }}
                  >
                    <span className="cell-text">{cell.value}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* TIMER - MOVED OUTSIDE GRID */}
        <div
          style={{
            color: "white",
            fontSize: "24px",
            letterSpacing: "3px",
            marginTop: "30px",
            marginLeft: "10px",
            fontFamily: "monospace",
            // textAlign: "center"
          }}
        >
          {savedTime !== null
            ? savedTime.toFixed(3) + "s"
            : (time / 1000).toFixed(3) + "s"}
        </div>
      </div>

    </div>
  );
}