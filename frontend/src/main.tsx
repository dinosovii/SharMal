import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ExperienceProvider } from "./experience";
import { LangProvider } from "./i18n";
import { DataProvider } from "./api";
import { AuthProvider } from "./auth";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <DataProvider>
            <ExperienceProvider><App /></ExperienceProvider>
          </DataProvider>
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>
);
