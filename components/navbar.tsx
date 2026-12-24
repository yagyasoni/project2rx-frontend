"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { BOOKING_URL } from "@/components/marketing/marketing-ui";
import { useChristmasSeason } from "@/hooks/use-christmas-season";
import ChristmasSnow from "@/components/ChristmasSnow";
import "../app/landing.css";

const navLinks = [
  { label: "Capabilities", href: "/#features" },
  { label: "Drug Intelligence", href: "/#drug-lookup" },
  { label: "Audit Reports", href: "/#audit-reports" },
  { label: "Inventory Exchange", href: "/#inventory-view" },
  { label: "Reimbursement Leads", href: "/#leads" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Support", href: "/#support" },
  { label: "Community", href: "https://forum.auditprorx.com", external: true },
];

// The forum is its own site, so it opens in a new tab like Log In.
// The desktop row only has room for it from 1366px; the footer always has it.
const newTab = { target: "_blank", rel: "noopener" };

const Logo = ({ christmas = false }: { christmas?: boolean }) => (
  <div className="relative flex items-center">
    <div
      className={`relative h-30 w-40 shrink-0 ${christmas ? "xmas-jingle" : ""}`}
    >
      <a href="/">
        <Image
          src="/brand/l1.png"
          alt="AuditProRx"
          fill
          priority
          sizes="160px"
          className="object-contain object-left"
        />
      </a>
    </div>
    {christmas && <ChristmasSnow />}
  </div>
);

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isChristmas = useChristmasSeason();

  const handleSectionClick = (e: React.MouseEvent, href: string) => {
    const match = href.match(/^\/?#(.+)$/);
    if (!match) return;

    const id = match[1];
    e.preventDefault();

    if (pathname === "/") {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${id}`);
    } else {
      router.push(`/#${id}`);
    }
  };

  const scheduleConsultation = () => {
    window.open(BOOKING_URL, "_blank");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-9xl items-center justify-between px-4 sm:pl-0 sm:px-7">
        <Logo christmas={isChristmas} />
        <nav className="hidden items-center gap-0.5 text-[11px] font-medium text-foreground md:flex lg:gap-2 lg:text-xs xl:gap-3 xl:text-sm">
          {navLinks.map((l) => (
            <a
              key={l.label}
              href={l.href}
              {...(l.external && newTab)}
              onClick={(e) => handleSectionClick(e, l.href)}
              className={`group relative cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1.5 text-white/70 transition-all duration-200 hover:bg-white/10 hover:text-white hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] lg:px-2.5 xl:px-3 ${l.external ? "hidden min-[1366px]:block" : ""}`}
            >
              {l.label}
              <span className="pointer-events-none absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-white/60 to-white/0 transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex lg:gap-4 xl:gap-8.5">
          <a
            href="/auth"
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer whitespace-nowrap text-[11px] font-medium text-white/90 hover:text-white lg:text-xs xl:text-sm"
          >
            Log In
          </a>
          <a
            href="/auth?mode=signup"
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer whitespace-nowrap rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-3 py-2 text-[11px] font-medium text-background shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:from-white animate-fadeInUp stagger-0 lg:px-4 lg:text-xs xl:text-sm"
          >
            Get Started
          </a>
        </div>
        {/* Mobile menu toggle */}
        <button
          onClick={() => setIsMobileMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={isMobileMenuOpen}
          className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface text-foreground md:hidden"
        >
          {isMobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>
      {/* Mobile menu panel */}
      {isMobileMenuOpen && (
        <div className="border-t border-border/60 bg-background/95 backdrop-blur md:hidden">
          <nav className="mx-auto flex max-w-9xl flex-col gap-1 px-4 py-4 text-sm font-medium text-white/90">
            {navLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                {...(l.external && newTab)}
                onClick={(e) => {
                  setIsMobileMenuOpen(false);
                  handleSectionClick(e, l.href);
                }}
                className="cursor-pointer rounded-md px-2 py-2 text-white/90 transition hover:bg-surface hover:text-white"
              >
                {l.label}
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-3 border-t border-border/60 pt-4">
              <a
                href="/auth"
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer px-2 text-sm font-medium text-white/90 hover:text-white"
              >
                Log In
              </a>
              <a
                href="/auth?mode=signup"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsMobileMenuOpen(false)}
                className="rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-4 py-2.5 text-center text-sm font-medium text-background shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:from-white"
              >
                Get Started — Free Trial
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
