import * as React from "react";
import { createRoot } from "react-dom/client";

function BusinessDashboard() {
  return <iframe title="YarnOS Business dashboard" src="./YarnOS.html" />;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode><BusinessDashboard /></React.StrictMode>
);
