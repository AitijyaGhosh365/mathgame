import React, { useState } from "react";

import Navbar from "../components/ConnectOperators/Navbar";
import UnlimitedMode from "../components/ConnectOperators/UnlimitedMode";
import DailyMode from "../components/ConnectOperators/DailyMode";

export default function ConnectOperators() {
  const [mode, setMode] = useState("unlimited");

  return (
    <div>
      <Navbar currentMode={mode} setMode={setMode} />

      {mode === "unlimited" && <UnlimitedMode />}
      {mode === "daily" && <DailyMode />}
    </div>
  );
}
