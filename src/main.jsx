import { startSync } from "./account/sync";
import { useWorkspace } from "./store/workspace";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { LanguageProvider } from "./context/LanguageContext";
import "./index.css";

startSync();

function Workspace() {
  const owner = useWorkspace(state => state.owner);
  return <App key={owner} />;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <Workspace />
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);

