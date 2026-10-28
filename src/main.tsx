import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";

const initialData = (window as Window & { __LUMENARY_BOOTSTRAP__?: import("./api").BootstrapData }).__LUMENARY_BOOTSTRAP__;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App initialData={initialData} />
    </BrowserRouter>
  </StrictMode>
);
if (initialData) hydrateRoot(document.getElementById("root")!, app);
else createRoot(document.getElementById("root")!).render(app);
