import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { keepUpToDate } from "./lib/updates";
import { getRouter } from "./router";
import "./styles.css";

const router = getRouter();

// The root route renders <html> itself, so it must mount on document: inside a
// <div>, React's event dispatch loops forever as soon as an input autofocuses.
createRoot(document).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

keepUpToDate();
