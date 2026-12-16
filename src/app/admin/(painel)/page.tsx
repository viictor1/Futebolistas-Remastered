import { requireAdminPage } from "@/server/auth/current-session";

export default async function AdminHomePage() {
  await requireAdminPage();
  return <h1 className="font-serif text-2xl font-bold">Matérias</h1>;
}
