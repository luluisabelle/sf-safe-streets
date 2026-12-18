"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/chat", label: "Chat" },
  { href: "/board", label: "Board" },
  { href: "/data", label: "Data" },
  { href: "/tools", label: "Tools" },
  { href: "/countermeasures", label: "Fixes" },
  { href: "/journal", label: "Build journal" },
  { href: "/feedback", label: "Feedback" },
  { href: "https://github.com/luluisabelle/sf-safe-streets", label: "GitHub" },
];

// One row on desktop, where the current page's marker sits on the header
// rule. On phones, a Menu button opens the same links as a ruled list.
export function NavLinks() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="contents" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="nav-links"
        onClick={() => setOpen(!open)}
        className="-mr-3 cursor-pointer p-3 font-medium md:hidden"
      >
        {open ? "Close" : "Menu"}
      </button>
      <ul
        id="nav-links"
        className={`${open ? "block" : "hidden"} w-full pb-4 md:flex md:w-auto md:gap-5 md:pb-0`}
      >
        {LINKS.map(({ href, label }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="border-t border-line md:border-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`block py-2.5 text-2xl font-semibold tracking-tight md:-mb-px md:border-b-2 md:py-5 md:text-sm md:font-normal md:tracking-normal ${
                  active ? "text-accent md:border-accent md:text-foreground" : "border-transparent hover:text-accent"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
