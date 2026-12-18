"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "/chat", label: "Chat" },
  { href: "/board", label: "Board" },
  { href: "/data", label: "Data" },
  { href: "/countermeasures", label: "Fixes" },
  { href: "/feedback", label: "Feedback" },
];

// How the project is built, rather than what a volunteer uses
const DEVELOPER_LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/journal", label: "Build journal" },
  { href: "https://github.com/luluisabelle/sf-safe-streets", label: "GitHub" },
];

const ITEM = "block py-2.5 text-2xl font-semibold tracking-tight md:text-sm md:font-normal md:tracking-normal";
// On desktop the current page's marker sits on the header rule
const TOP_ITEM = `${ITEM} md:-mb-px md:border-b-2 md:py-5`;

// One row on desktop, with the developer pages in a dropdown. On phones, a
// Menu button opens everything as one ruled list, developer pages last.
export function NavLinks() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const devRef = useRef<HTMLLIElement>(null);
  const devButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!devOpen) return;
    const closeOutside = (e: PointerEvent) => {
      if (!devRef.current?.contains(e.target as Node)) setDevOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [devOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const devActive = DEVELOPER_LINKS.some((l) => isActive(l.href));

  function closeAll() {
    setOpen(false);
    setDevOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Escape" || (!open && !devOpen)) return;
    // Hand focus back to whichever button opened the menu
    (devOpen ? devButtonRef : menuRef).current?.focus();
    closeAll();
  }

  return (
    <div className="contents" onKeyDown={handleKeyDown}>
      <button
        ref={menuRef}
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
        {LINKS.map(({ href, label }) => (
          <li key={href} className="border-t border-line md:border-0">
            <Link
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              onClick={closeAll}
              className={`${TOP_ITEM} ${
                isActive(href)
                  ? "text-accent md:border-accent md:text-foreground"
                  : "border-transparent hover:text-accent"
              }`}
            >
              {label}
            </Link>
          </li>
        ))}
        <li
          ref={devRef}
          onBlur={(e) => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setDevOpen(false);
          }}
          className="relative border-t-2 border-foreground md:border-0"
        >
          <p className="pt-4 pb-1 opacity-70 md:hidden">Developer</p>
          <button
            ref={devButtonRef}
            type="button"
            aria-expanded={devOpen}
            aria-controls="nav-developer"
            onClick={() => setDevOpen(!devOpen)}
            className={`${TOP_ITEM} cursor-pointer max-md:hidden ${
              devActive ? "border-accent" : "border-transparent hover:text-accent"
            }`}
          >
            Developer
            <span aria-hidden className="ml-1.5 inline-block w-2 font-semibold text-accent">
              {devOpen ? "−" : "+"}
            </span>
          </button>
          <ul
            id="nav-developer"
            className={`md:absolute md:top-full md:right-0 md:z-20 md:w-44 md:border md:border-foreground md:bg-background ${
              devOpen ? "" : "md:hidden"
            }`}
          >
            {DEVELOPER_LINKS.map(({ href, label }) => (
              <li key={href} className="border-line not-first:border-t">
                <Link
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  onClick={closeAll}
                  className={`${ITEM} md:px-4 md:py-3 md:hover:bg-foreground md:hover:text-background ${
                    isActive(href) ? "text-accent" : "max-md:hover:text-accent"
                  }`}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </div>
  );
}
