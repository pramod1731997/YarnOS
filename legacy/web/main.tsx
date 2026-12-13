import * as React from "react";
import { createRoot } from "react-dom/client";

function AccessPreview() {
  return <iframe title="YarnOS accounts and dashboard" src="./YarnOS.html" />;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode><AccessPreview /></React.StrictMode>
);
