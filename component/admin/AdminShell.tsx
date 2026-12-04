"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Users,
  History,
  BarChart3,
  Sparkles,
  ExternalLink,
  Menu,
  X,
  Compass,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  {
    label: "Destinations",
    href: "/admin/destinations",
    icon: MapPin,
    exact: false,
  },
  {
    label: "Add Destination",
    href: "/admin/destinations/new",
    icon: PlusCircle,
    exact: true,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
    exact: false,
  },
  {
    label: "Login History",
    href: "/admin/login-history",
    icon: History,
    exact: false,
  },
  {
    label: "User Analytics",
    href: "/admin/analytics/users",
    icon: BarChart3,
    exact: false,
  },
];

const aiToolNavItems = [
  {
    label: "AI Content Studio",
    href: "/admin/ai-content",
    icon: Sparkles,
    exact: false,
  },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isNavActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    if (href === "/admin/destinations") {
      return (
        pathname === "/admin/destinations" ||
        (pathname.startsWith("/admin/destinations/") &&
          pathname !== "/admin/destinations/new")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#14291c] text-white">
      <div>
        <div className="border-b border-white/10 px-6 py-6">
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3"
          >
            <Image
              src="/logo.png"
              alt="Kerala Explorer"
              width={38}
              height={38}
              className="h-9 w-9 rounded-lg bg-white/10 object-contain p-1"
            />
            <div>
              <p className="font-serif text-lg leading-none text-[#e8c37e]">
                Kerala Explorer
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[2.5px] text-white/65">
                Admin Studio
              </p>
            </div>
          </Link>
        </div>

        <nav aria-label="Admin Navigation" className="space-y-1.5 px-4 py-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#A27C45] text-white shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-[#e8c37e]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4">
            <p className="px-4 pb-2 text-[10px] font-semibold uppercase tracking-[2.2px] text-[#e8c37e]/80">
              AI Tools
            </p>
            <div className="space-y-1.5">
              {aiToolNavItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#A27C45] text-white shadow-sm"
                        : "text-white/80 hover:bg-white/10 hover:text-[#e8c37e]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/10 px-4 py-5">
        <Link
          href="/destination"
          className="flex items-center justify-between rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-white/85 transition-colors hover:border-[#e8c37e] hover:text-[#e8c37e]"
        >
          <span className="flex items-center gap-2">
            <Compass className="h-3.5 w-3.5" />
            Public Destinations
          </span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-white/85 transition-colors hover:border-[#e8c37e] hover:text-[#e8c37e]"
        >
          <span>View Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="relative z-[60] flex min-h-screen bg-[#F8F7F2] text-[#14291c]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
          className="fixed inset-0 z-[70] flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin navigation"
              className="absolute right-4 top-5 rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#e5e2d8] bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-5 sm:py-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation"
              className="shrink-0 rounded-lg border border-[#e5e2d8] p-2 text-[#14291c] hover:border-[#A27C45] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[2px] text-[#A27C45] sm:tracking-[2.5px]">
                Kerala Explorer Management
              </p>
              <h1 className="truncate font-serif text-lg font-normal text-[#14291c] sm:text-xl">
                Administrator Dashboard
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <UserButton />
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-5 sm:py-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
