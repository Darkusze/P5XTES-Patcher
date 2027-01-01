import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/big-shoulders-display";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "./index.css";
import App from "./App";
import { I18nProvider } from "./i18n/useI18n";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
);
