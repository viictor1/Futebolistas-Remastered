import type { MetadataRoute } from "next";

import { getEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    // O painel também manda noindex; aqui é só para robôs não gastarem tempo com ele.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${getEnv().APP_URL}/sitemap.xml`,
  };
}
