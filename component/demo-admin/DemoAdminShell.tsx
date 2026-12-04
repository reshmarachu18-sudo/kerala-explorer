"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Compass,
  ExternalLink,
  History,
  Info,
  LayoutDashboard,
  MapPin,
  Menu,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";

const demoNavItems = [
  { label: "Dashboard", href: "/demo-admin", icon: LayoutDashboard, exact: true },
  {
    label: "Destinations",
    href: "/demo-admin/destinations",
    icon: MapPin,
    exact: false,
  },
  {
    label: "Add Destination",
    href: "/demo-admin/destinations/new",
    icon: PlusCircle,
    exact: true,
  },
  {
    label: "Users",
    href: "/demo-admin/users",
    icon: Users,
    exact: false,
  },
  {
    label: "Login History",
    href: "/demo-admin/login-history",
    icon: History,
    exact: false,
  },
  {
    label: "User Analytics",
    href: "/demo-admin/analytics",
    icon: BarChart3,
    exact: false,
  },
];

const demoAiNavItems = [
  {
    label: "AI Content Studio",
    href: "/demo-admin/ai-content",
    icon: Sparkles,
    exact: false,
  },
];

export default function DemoAdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { resetDemo, resetNotice, dismissResetNotice } = useDemoAdmin();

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
    if (href === "/demo-admin/destinations") {
      return (
        pathname === "/demo-admin/destinations" ||
        (pathname.startsWith("/demo-admin/destinations/") &&
          pathname !== "/demo-admin/destinations/new")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleReset = () => {
    resetDemo();
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#14291c] text-white">
      <div>
        <div className="border-b border-white/10 px-6 py-6">
          <Link
            href="/demo-admin"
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
                Demo Studio
              </p>
            </div>
          </Link>
        </div>

        <nav
          aria-label="Demo Admin Navigation"
          className="space-y-1.5 px-4 py-6"
        >
          {demoNavItems.map((item) => {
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
                    ? "bg-[#A27C45] text-white"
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
              {demoAiNavItems.map((item) => {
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
                        ? "bg-[#A27C45] text-white"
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

      <div className="space-y-2.5 border-t border-white/10 px-4 py-5">
        <button
          type="button"
          onClick={handleReset}
          className="flex w-full items-center justify-between rounded-xl border border-[#e8c37e]/35 bg-[#e8c37e]/10 px-4 py-2.5 text-xs font-semibold text-[#e8c37e] transition-colors hover:bg-[#e8c37e] hover:text-[#14291c]"
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </span>
        </button>

        <Link
          href="/destination"
          onClick={() => setMobileOpen(false)}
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
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-white/85 transition-colors hover:border-[#e8c37e] hover:text-[#e8c37e]"
        >
          <span>Back to Website</span>
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="relative z-[60] flex min-h-screen w-full overflow-x-hidden bg-[#F8F7F2] text-[#14291c]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo Admin navigation drawer"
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
              aria-label="Close demo navigation"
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
        <header className="sticky top-0 z-30 border-b border-[#e5e2d8] bg-white/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open demo navigation"
                className="shrink-0 rounded-lg border border-[#e5e2d8] p-2 text-[#14291c] hover:border-[#A27C45] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="truncate font-serif text-xl font-normal text-[#14291c] sm:text-[22px]">
                Administrator Studio Demo
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A27C45]/50 bg-[#F8F7F2] px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:bg-[#A27C45] hover:text-white sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#14291c] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45] sm:text-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Website
              </Link>
            </div>
          </div>

          {/* Single Compact Portfolio Demo Notice */}
          <div className="border-t border-[#e5e2d8] bg-[#14291c] px-4 py-2.5 text-white sm:px-6 lg:px-8">
            <p className="flex items-center gap-2 text-xs font-medium text-[#e8c37e] sm:text-sm">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                Interactive Portfolio Demo — All information displayed is sample
                data. Changes are temporary.
              </span>
            </p>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {resetNotice && (
            <div
              role="status"
              className="mb-6 flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-950"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                {resetNotice}
              </span>
              <button
                type="button"
                onClick={dismissResetNotice}
                className="font-semibold text-emerald-900 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
