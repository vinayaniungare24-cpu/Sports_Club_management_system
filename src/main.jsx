import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "../css/style.css";
import "../css/responsive.css";
import "../js/bg-animation.js";

createRoot(document.getElementById("root")).render(
  <React.StrictMode><App /></React.StrictMode>
);
