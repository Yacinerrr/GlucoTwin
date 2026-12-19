import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "motion/react";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "./index.css";
import "./i18n";
import App from "./App.tsx";
import { AuthProvider } from "./context/Authcontext";
import { CurrentPatientProvider } from "./context/CurrentPatientContext";
import { SettingsProvider } from "./context/SettingsContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <SettingsProvider>
      <AuthProvider>
        <CurrentPatientProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </CurrentPatientProvider>
      </AuthProvider>
      </SettingsProvider>
    </MotionConfig>
  </StrictMode>,
);
