import * as React from "react";
import { createRoot } from "react-dom/client";

function DesignPreview() {
  return <iframe title="YarnOS dashboard concepts" src="./YarnOS.html" />;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode><DesignPreview /></React.StrictMode>
);
