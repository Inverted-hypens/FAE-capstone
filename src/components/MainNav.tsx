"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/brief", label: "Brief" },
  { href: "/results/demo", label: "Results", matchPrefix: "/results" },
  { href: "/boards", label: "Boards" },
  { href: "/health", label: "Health" },
];

export default function MainNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-wrap gap-x-4 gap-y-1 md:items-center md:gap-6">
      {navLinks.map((link) => {
        const isActive =
          link.href === "/"
            ? pathname === "/"
            : link.matchPrefix
              ? pathname.startsWith(link.matchPrefix)
              : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className="text-sm text-foreground hover:text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:underline aria-[current=page]:underline-offset-4"
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
