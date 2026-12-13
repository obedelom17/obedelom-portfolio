import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { adminSession } from "@/lib/admin.functions";

// The admin session is an httpOnly cookie; the server tells us whether it is valid.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { admin } = await adminSession();
    if (!admin) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
