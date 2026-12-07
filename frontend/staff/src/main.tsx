import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { NotFound } from "./components/not-found";
import { Spinner } from "./components/ui";
import { parseSearch, stringifySearch } from "./lib/nav";
import { routeTree } from "./routeTree.gen";
import { installEnterNext } from "./lib/enter-next";
import "./styles.css";

const router = createRouter({
  routeTree,
  basepath: "/staff",
  defaultNotFoundComponent: NotFound,
  // camera pages load MediaPipe (large, split per route): show a loader if it takes long
  defaultPendingComponent: () => (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner />
    </div>
  ),
  defaultPreload: "intent",
  scrollRestoration: true,
  parseSearch,
  stringifySearch,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

installEnterNext(); // Enter = next field, last field = submit
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
