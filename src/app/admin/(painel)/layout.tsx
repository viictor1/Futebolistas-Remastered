import { logoutAction } from "@/app/admin/actions/auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/server/auth/current-session";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const { user } = await requireAdminPage();
  return (
    <AdminShell userName={user.name} logoutAction={logoutAction}>
      {children}
    </AdminShell>
  );
}
