import { SiteShell } from "@/components/public/site-shell";
import { listSectionsForNav } from "@/server/articles/public";

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const sections = await listSectionsForNav();
  return <SiteShell sections={sections}>{children}</SiteShell>;
}
