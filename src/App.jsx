import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import Home from "./pages/Home";
import ConnectOperators from "./pages/ConnectOperators";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/connect-operators" element={<ConnectOperators />} />
      </Routes>
    </BrowserRouter>
  );
}
