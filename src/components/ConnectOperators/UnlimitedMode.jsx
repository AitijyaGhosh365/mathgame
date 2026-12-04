// components/UnlimitedMode.jsx
import React from "react";
import { useState, useEffect } from "react";
// import "../App.css";


export default function UnlimitedMode() {
  
const CELL_SIZE = 44;
const ops = ["+", "-", "*","+", "-", "*", "/"];

/* ---------- GRID ---------- */
function generateGrid(size) {
  const grid = [];
  let opIndex = 0;

  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      if ((r + c) % 2 === 0)
        row.push({ type: "num", value: Math.floor(Math.random() * 9) + 1 });
      else {
        row.push({ type: "op", value: ops[Math.floor(Math.random() * ops.length)] });

        opIndex++;
      }
    }
    grid.push(row);
  }
  // console.log(grid)
  return grid;
}

/* ---------- RANDOM PATH ---------- */
function randomPath(size) {
  let r = 0, c = 0;
  const path = [{ row: 0, col: 0 }];

  while (r < size - 1 || c < size - 1) {
    const moves = [];
    if (r < size - 1) moves.push({ row: r + 1, col: c });
    if (c < size - 1) moves.push({ row: r, col: c + 1 });

    const pick = moves[Math.floor(Math.random() * moves.length)];
    r = pick.row; c = pick.col;
    path.push({ row: r, col: c });
  }
  return path;
}

/* ---------- EVALUATE ALWAYS INTEGER ---------- */
function evaluatePath(path, grid) {
  let res = null, op = null;

  for (const step of path) {
    const cell = grid[step.row][step.col];

    if (cell.type === "num") {
      if (res === null) res = cell.value;
      else if (op === "+") res += cell.value;
      else if (op === "-") res -= cell.value;
      else if (op === "*") res *= cell.value;
      else if (op === "/") res /= cell.value;
    }
    else op = cell.value;
  }
  return res;
}


  /* -------- DEFAULT = MEDIUM (6x6) -------- */
  const [size, setSize] = useState(6);
  const [grid, setGrid] = useState(() => generateGrid(6));
  const [difficulty, setDifficulty] = useState("medium");

  const [path, setPath] = useState([{ row: 0, col: 0 }]);
  const [target, setTarget] = useState(null);
  const [showResult, setShowResult] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);

  const last = () => path[path.length - 1];
  const finalReached = last().row === size - 1 && last().col === size - 1;

  const adjacent = (a, b) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
  const center = (r, c) => ({ x: c * CELL_SIZE + CELL_SIZE / 2, y: r * CELL_SIZE + CELL_SIZE / 2 });

  /* ---------- NEW TARGET AFTER GRID CHANGE ---------- */
  useEffect(() => {
    function findIntegerTarget() {
      let attempts = 0;

      while (attempts < 100) {
        const p = randomPath(size);
        const value = evaluatePath(p, grid);

        if (Number.isInteger(value)) {
          setTarget(value);
          return;
        }
        attempts++;
      }

      console.log("No integer found — Regenerating grid...");
      const newGrid = generateGrid(size);
      setGrid(newGrid);
    }

    findIntegerTarget();
  }, [size, grid]);


  
useEffect(() => {
  const value = evaluatePath(path, grid);
  const isCorrect = Number(value.toFixed(2)) === target;

  const reachedEnd =
    path[path.length - 1].row === size - 1 &&
    path[path.length - 1].col === size - 1;

  const oldStyle = document.getElementById("dynamic-active-style");
  if (oldStyle) oldStyle.remove();

  if (reachedEnd) {
    const style = document.createElement("style");
    style.id = "dynamic-active-style";

    style.innerHTML = `
      .cell.active {
        background: ${isCorrect ? "#75ff75ff" : "#fa5757ff"} !important;
      }

      .connecting-lines {
        stroke: ${isCorrect ? "#75ff75ff" : "#fa5757ff"} !important;
      }
    `;

    document.head.appendChild(style);
  }
}, [path, size, grid, target]);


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



  /* ---------- MOUSE DRAW LOGIC ---------- */
  function handleDown(r, c) {
    if (path.length === 1 && (r !== 0 || c !== 0)) return;

    if (finalReached) {
      const i = path.findIndex(p => p.row === r && p.col === c);
      if (i !== -1) setPath(path.slice(0, i + 1));
      return;
    }
    const pos = { row: r, col: c };
    const i = path.findIndex(p => p.row === r && p.col === c);
    if (i !== -1) { setPath(path.slice(0, i + 1)); setIsDrawing(true); return; }
    if (adjacent(last(), pos)) { setPath([...path, pos]); setIsDrawing(true); }
  }

  function handleEnter(r, c) {
    if (!isDrawing) return;
    if (r < 0 || r >= size || c < 0 || c >= size) return;

    if (finalReached) {
      const i = path.findIndex(p => p.row === r && p.col === c);
      if (i !== -1) setPath(path.slice(0, i + 1));
      return;
    }
    const pos = { row: r, col: c };
    const i = path.findIndex(p => p.row === r && p.col === c);
    if (i !== -1) setPath(path.slice(0, i + 1));
    else if (adjacent(last(), pos)) setPath([...path, pos]);
  }

  function handleUp() { setIsDrawing(false); }

  function handleTouchMove(e) {
    if (!isDrawing) return;
    e.preventDefault();
    
    const touch = e.touches[0];
    const gridWrapper = e.currentTarget;
    const rect = gridWrapper.getBoundingClientRect();
    
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    const col = Math.floor(x / CELL_SIZE);
    const row = Math.floor(y / CELL_SIZE);
    
    handleEnter(row, col);
  }

  /* ---------- RESET + DIFFICULTY ---------- */
  function resetGame(newSize, sizeLabel) {
    setSize(newSize);
    setDifficulty(sizeLabel);
    setGrid(generateGrid(newSize));
    setPath([{ row: 0, col: 0 }]);
  }

  

  // console.log(path[path.length - 1].row === size - 1 && path[path.length - 1].col === size - 1);
  /* ---------------- UI ---------------- */
  return (
    <div className="app" onMouseUp={handleUp} onMouseLeave={handleUp}>


      {/* DIFFICULTY BUTTONS */}
      <div className="mode-wrapper">
        <button 
          onClick={() => resetGame(4, "easy")} 
          className={`mode-button ${difficulty === "easy" ? "active-mode" : ""}`}
        >
          EASY
        </button>

        <button 
          onClick={() => resetGame(6, "medium")} 
          className={`mode-button ${difficulty === "medium" ? "active-mode" : ""}`}
        >
          MEDIUM
        </button>

        <button 
          onClick={() => resetGame(9, "hard")} 
          className={`mode-button ${difficulty === "hard" ? "active-mode" : ""}`}
        >
          HARD
        </button>
      </div>

      <div>
        <span style={{ color: "#ffffff", fontSize: "75px" }}>{target}</span>
      </div>

      {/* GRID */}
      <div className="grid-sum-container">

      
      <div 
        className="grid-wrapper"
        style={{ 
          width: size * CELL_SIZE, 
          height: size * CELL_SIZE,
          touchAction: 'none'
        }}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleUp}
      >

        <svg width={size * CELL_SIZE} height={size * CELL_SIZE} className="path-svg">
          {path.map((p, i) => i > 0 &&
            <line key={i}
              x1={center(path[i - 1].row, path[i - 1].col).x}
              y1={center(path[i - 1].row, path[i - 1].col).y}
              x2={center(p.row, p.col).x}
              y2={center(p.row, p.col).y}
              className="connecting-lines"

              
            />
          )}
        </svg>

        <div
          className="grid-container"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${size},${CELL_SIZE}px)`,
            gridTemplateRows: `repeat(${size},${CELL_SIZE}px)`,
          }}>

          {grid.map((row, r) =>
            row.map((cell, c) => {
               const active = path.some(p => p.row === r && p.col === c);
              return (
                <div
                key={`${r}-${c}`}
                className={`cell ${(active || (r === 0 && c === 0) || (r === size - 1 && c === size - 1)) ? "active" : ""}`}
                onMouseDown={() => handleDown(r, c)}
                onMouseEnter={() => handleEnter(r, c)}
                onTouchStart={(e) => { e.preventDefault(); handleDown(r, c); }}
                >
                <span className="cell-text">{cell.value}</span>
                </div>

              );
            })
          )}

        </div>


      </div>
        
      <div className="sumSection">
        {showResult && (
          <div style={{ margin: "10px 0", fontSize: "20px" }}>
            <span style={{ color: "#ffffff" }}>{Number(evaluatePath(path, grid).toFixed(2))}</span>
          </div>
        )}
        
        <button 
          onClick={() => setShowResult(s => !s)} 
          className={`eye-btn ${showResult ? "on" : "off"}`}
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>
      
       </div>
    </div>
  );
}

