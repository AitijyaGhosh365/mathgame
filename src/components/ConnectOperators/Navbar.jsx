// components/Navbar.jsx
import React from "react";

export default function Navbar({ currentMode, setMode }) {
  return (
    <div className="navbar" >
      <h1 className="navbar-title">Aporema</h1>
      <div className="mode-wrapper">
        <button
          onClick={() => setMode("daily")}
          className={`mode-button ${
            currentMode === "daily" ? "active-mode" : ""
          }`}
        >
          Daily
        </button>

        <button
          onClick={() => setMode("unlimited")}
          className={`mode-button ${
            currentMode === "unlimited" ? "active-mode" : ""
          }`}
        >
          Unlimited
        </button>
      </div>
    </div>
  );
}
