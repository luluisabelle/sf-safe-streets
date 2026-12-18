"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/chat", label: "Chat" },
  { href: "/board", label: "Board" },
  { href: "/data", label: "Data" },
  { href: "/tools", label: "Tools" },
  { href: "/countermeasures", label: "Fixes" },
  { href: "/journal", label: "Build journal" },
  { href: "/feedback", label: "Feedback" },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <>
      {LINKS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={
              active
                ? "border-b-2 border-accent font-medium text-accent"
                : "border-b-2 border-transparent opacity-70 hover:opacity-100"
            }
          >
            {label}
          </Link>
        );
      })}
    </>
  );
}
