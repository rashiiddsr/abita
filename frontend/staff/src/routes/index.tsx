import { createFileRoute, redirect } from "@tanstack/react-router";

// /staff -> /staff/dashboard (not signed in: the _auth layout redirects to /staff/login)
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", replace: true });
  },
});
