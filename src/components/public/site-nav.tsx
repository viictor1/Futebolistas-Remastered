"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Matérias" },
  { href: "/historia", label: "História" },
];

export function SiteNav() {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-6 font-sans text-sm text-muted">
      {LINKS.map((link) => {
        const current = pathname === link.href;
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={current ? "text-ink" : "transition-colors hover:text-ink"}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
