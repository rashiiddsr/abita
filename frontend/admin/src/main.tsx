import "@fontsource-variable/inter";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { NotFound } from "@/components/not-found";
import { parseSearch, stringifySearch } from "@/lib/nav";
import { routeTree } from "./routeTree.gen";
import { installEnterNext } from "@/lib/enter-next";
import "./styles.css";

const router = createRouter({
  routeTree,
  basepath: "/admin",
  defaultNotFoundComponent: NotFound,
  defaultPreload: "intent",
  scrollRestoration: true,
  // plain query strings (?chip=telat&detail=12), not TanStack's default JSON format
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
