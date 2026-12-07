import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/shell";

// Dashboard layout (sidebar + header) for all pages that require login. AppShell waits for the session (/api/v1/me):
// not signed in -> /login, password from admin/email -> /change-password.
export const Route = createFileRoute("/_app")({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
