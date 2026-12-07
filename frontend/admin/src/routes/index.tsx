import { createFileRoute, redirect } from "@tanstack/react-router";

// /admin -> /admin/dashboard (not signed in: the _app layout redirects to /admin/login)
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", replace: true });
  },
});
