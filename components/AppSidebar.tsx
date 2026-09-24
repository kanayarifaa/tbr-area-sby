"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";

type NavItem = {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
  icon: "home" | "activity" | "qris" | "admin";
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Home",
    match: (pathname) => pathname === "/",
    icon: "home",
  },
  {
    href: "/activity",
    label: "Branch Activity Hub",
    match: (pathname) =>
      pathname === "/activity" || pathname.startsWith("/activity/"),
    icon: "activity",
  },
  {
    href: "/frame-qris-lvm",
    label: "Frame Qris LVM",
    match: (pathname) =>
      pathname === "/frame-qris-lvm" ||
      pathname.startsWith("/frame-qris-lvm/") ||
      pathname === "/qris-generator" ||
      pathname.startsWith("/qris-generator/"),
    icon: "qris",
  },
  {
    href: "/admin",
    label: "Admin",
    match: (pathname) =>
      pathname === "/admin" || pathname.startsWith("/admin/"),
    icon: "admin",
  },
];

const STORAGE_KEY = "tf-sidebar-expanded";

const SidebarExpandContext = createContext(false);

function NavIcon({
  name,
  className,
}: {
  name: NavItem["icon"];
  className?: string;
}) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (name === "home") {
    return (
      <svg {...common}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5.5 9.5V20h13V9.5" />
        <path d="M9.5 20v-6h5v6" />
      </svg>
    );
  }

  if (name === "activity") {
    return (
      <svg {...common}>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M8 15v-4" />
        <path d="M12 15V8" />
        <path d="M16 15v-6" />
      </svg>
    );
  }

  if (name === "qris") {
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.1" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.1" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.1" />
        <rect x="13.5" y="13.5" width="3" height="3" rx="0.4" />
        <rect x="18" y="13.5" width="2.5" height="2.5" rx="0.4" />
        <rect x="13.5" y="18" width="2.5" height="2.5" rx="0.4" />
        <rect x="16.8" y="16.8" width="3.7" height="3.7" rx="0.4" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="8" r="3.25" />
      <path d="M5.5 19.5c1.6-3.2 4-4.75 6.5-4.75S16.9 16.3 18.5 19.5" />
    </svg>
  );
}

function SidebarNavTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute top-1/2 left-[calc(100%+0.625rem)] z-[70] -translate-y-1/2 rounded-lg border border-[#e4e9ef] bg-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#003d79] shadow-[0_8px_20px_rgba(0,61,121,0.14)]"
    >
      {label}
    </span>
  );
}

function SidebarNavItem({
  item,
  expanded,
  showTooltip,
  onNavigate,
}: {
  item: NavItem;
  expanded: boolean;
  /** Custom tooltip for collapsed desktop icon rail only. */
  showTooltip: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() || "/";
  const active = item.match(pathname);
  const [tipOpen, setTipOpen] = useState(false);
  const tooltipVisible = showTooltip && tipOpen;

  return (
    <li className="relative">
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        onMouseEnter={() => {
          if (showTooltip) setTipOpen(true);
        }}
        onMouseLeave={() => setTipOpen(false)}
        onFocus={() => {
          if (showTooltip) setTipOpen(true);
        }}
        onBlur={() => setTipOpen(false)}
        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007dff] ${
          active
            ? "bg-[#007dff] text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)]"
            : "text-[#003d79] hover:bg-[#eef7ff]"
        } ${expanded ? "" : "justify-center px-2"}`}
      >
        <NavIcon
          name={item.icon}
          className={`h-5 w-5 shrink-0 ${
            active ? "text-white" : "text-[#007dff]"
          }`}
        />
        {expanded ? (
          <span className="min-w-0 truncate leading-snug">{item.label}</span>
        ) : null}
      </Link>
      {tooltipVisible ? <SidebarNavTooltip label={item.label} /> : null}
    </li>
  );
}

function NavLinks({
  expanded,
  showTooltip = false,
  onNavigate,
}: {
  expanded: boolean;
  showTooltip?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
        <SidebarNavItem
          key={item.href}
          item={item}
          expanded={expanded}
          showTooltip={showTooltip}
          onNavigate={onNavigate}
        />
      ))}
    </ul>
  );
}

export function AppSidebarProvider({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const titleId = useId();
  const pathname = usePathname() || "/";

  useEffect(() => {
    try {
      setExpanded(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <SidebarExpandContext.Provider value={expanded}>
      {/* Mobile top bar + menu button */}
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-[#e4e9ef] bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#eef7ff] text-[#003d79] ring-1 ring-[#d9e2f3] transition hover:bg-[#e0f0ff]"
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          aria-controls="app-mobile-drawer"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
          </svg>
        </button>
        <p className="min-w-0 truncate text-sm font-semibold text-[#003d79]">
          Transaction &amp; Funding Tools
        </p>
      </div>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <button
          type="button"
          aria-label="Close navigation"
          className={`absolute inset-0 bg-[#003d79]/35 transition-opacity ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          id="app-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={`absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-white shadow-[8px_0_30px_rgba(0,61,121,0.18)] transition-transform duration-200 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#e4e9ef] px-4 py-4">
            <p id={titleId} className="text-sm font-semibold text-[#003d79]">
              Navigation
            </p>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5f6f7f] hover:bg-[#eef7ff]"
              aria-label="Close navigation"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <nav className="flex-1 px-3 py-4" aria-label="Primary">
            <NavLinks
              expanded
              showTooltip={false}
              onNavigate={() => setMobileOpen(false)}
            />
          </nav>
        </aside>
      </div>

      {/* Desktop left rail — overflow visible when collapsed so tooltips are not clipped */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[#e4e9ef] bg-white/95 shadow-[4px_0_24px_rgba(0,61,121,0.06)] backdrop-blur transition-[width] duration-200 ease-out md:flex ${
          expanded ? "w-60 overflow-hidden" : "w-16 overflow-visible"
        }`}
        aria-label="Primary"
      >
        <div
          className={`flex h-16 items-center border-b border-[#e4e9ef] ${
            expanded ? "px-4" : "justify-center px-2"
          }`}
        >
          {expanded ? (
            <p className="truncate text-xs font-semibold tracking-wide text-[#003d79] uppercase">
              T&amp;F Tools
            </p>
          ) : (
            <span
              aria-hidden
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef7ff] text-[11px] font-bold text-[#007dff]"
            >
              T&amp;F
            </span>
          )}
        </div>

        <nav
          className={`flex-1 py-4 ${
            expanded ? "overflow-y-auto px-3" : "overflow-visible px-2"
          }`}
        >
          <NavLinks expanded={expanded} showTooltip={!expanded} />
        </nav>

        <div className={`border-t border-[#e4e9ef] py-3 ${expanded ? "px-3" : "px-2"}`}>
          <button
            type="button"
            onClick={toggleExpanded}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#5f6f7f] transition hover:bg-[#eef7ff] hover:text-[#003d79] ${
              expanded ? "" : "justify-center px-2"
            }`}
            aria-pressed={expanded}
            aria-label={expanded ? "Collapse navigation" : "Expand navigation"}
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-5 w-5 shrink-0 transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden
            >
              <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {expanded ? <span>Collapse</span> : <span className="sr-only">Expand</span>}
          </button>
        </div>
      </aside>

      {children}
    </SidebarExpandContext.Provider>
  );
}

export function AppSidebar({ children }: { children?: ReactNode }) {
  return <AppSidebarProvider>{children}</AppSidebarProvider>;
}

/** Content offset for the fixed desktop sidebar. */
export function AppSidebarOffset({ children }: { children: ReactNode }) {
  const expanded = useContext(SidebarExpandContext);
  return (
    <div
      className={`min-w-0 flex-1 transition-[padding] duration-200 ease-out ${
        expanded ? "md:pl-60" : "md:pl-16"
      }`}
    >
      {children}
    </div>
  );
}
