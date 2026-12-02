
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import {
  Show,
  UserButton,
} from "@clerk/nextjs";

import { Menu, X, Search } from "lucide-react";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Destination", href: "/destination" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathName = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isActive = (href: string) =>
    pathName === href ||
    (href !== "/" && pathName.startsWith(href + "/"));

 const router = useRouter(); 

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

const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  const query = searchQuery.trim();

  if (!query) return;

  router.push(
    `/destination?search=${encodeURIComponent(query)}`
  );

  setMobileOpen(false);
};

  const searchForm = (
    <form onSubmit={handleSearch} className="flex items-center">
      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search destinations..."
        aria-label="Search destinations"
        className="
          min-w-0 w-full rounded-l-lg
          border border-[#A27C45]
          bg-white px-3 py-2
          text-sm text-[#152B48]
          placeholder:text-gray-400
          outline-none
          focus:ring-2 focus:ring-[#A27C45]/30
          lg:w-36 xl:w-52
        "
      />

      <button
        type="submit"
        aria-label="Search"
        className="
          flex items-center justify-center
          rounded-r-lg border border-[#A27C45]
          bg-[#A27C45] p-2
          text-white
          transition-colors duration-300
          hover:border-[#866537]
          hover:bg-[#866537]
        "
      >
        <Search size={20} strokeWidth={2} />
      </button>
    </form>
  );

  return (
    <header className="fixed left-0 top-0 z-50 w-full bg-white/95 shadow-sm backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 lg:gap-4 lg:px-6 lg:py-5">

        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 sm:gap-3"
          onClick={() => setMobileOpen(false)}
        >
          <Image
            src="/logo.png"
            alt="Kerala Explorer logo"
            width={45}
            height={45}
            priority
            className="h-9 w-9 object-contain sm:h-10 sm:w-10"
          />

          <div className="flex flex-col leading-tight">
            <span className="text-lg font-extrabold tracking-wide text-[#152B48] sm:text-xl">
              KERALA
            </span>

            <span className="text-[9px] font-bold tracking-[2px] text-[#A27C45] sm:text-[10px]">
              EXPLORER
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-3.5 lg:flex xl:gap-6">

          {/* Navigation Links */}
          {navLinks.map((link) => {
            const active = isActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`
                  relative whitespace-nowrap
                  py-2 text-[15px] font-medium
                  transition-colors duration-300

                  after:absolute
                  after:bottom-0
                  after:left-0
                  after:h-[2px]
                  after:bg-[#A27C45]
                  after:transition-all
                  after:duration-300

                  hover:text-[#A27C45]
                  hover:after:w-full

                  ${
                    active
                      ? "font-semibold text-[#A27C45] after:w-full"
                      : "text-[#152B48] after:w-0"
                  }
                `}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Search */}
          {searchForm}

          {/* Enquire Button */}
          <Link
            href="/contact"
            className="
              whitespace-nowrap rounded-full
              bg-[#A27C45] px-5 py-2.5
              text-sm font-semibold text-white
              shadow-sm
              transition-all duration-300
              hover:-translate-y-0.5
              hover:bg-[#866537]
              hover:shadow-md
            "
          >
            Enquire
          </Link>

         
          <Show when="signed-in">
            <UserButton />
          </Show>
        </div>

        {/* Mobile Account & Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <Show when="signed-in">
            <UserButton />
          </Show>

          <button
            type="button"
            className="rounded-lg p-2 text-[#152B48] transition-colors hover:bg-[#A27C45]/10"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-gray-100 bg-white px-5 py-5 shadow-lg sm:px-6 sm:py-6 lg:hidden"
        >
          <div className="flex flex-col gap-5">

            {/* Mobile Links */}
            {navLinks.map((link) => {
              const active = isActive(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`
                    border-b border-gray-100 pb-3
                    text-base font-medium
                    transition-colors duration-300
                    hover:text-[#A27C45]
                    ${
                      active
                        ? "font-semibold text-[#A27C45]"
                        : "text-[#152B48]"
                    }
                  `}
                >
                  {link.label}
                </Link>
              );
            })}

            {/* Mobile Search */}
            {searchForm}

            {/* Mobile Enquire */}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-full bg-[#A27C45] px-6 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#866537]"
            >
              Enquire
            </Link>

            
          </div>
        </div>
      )}
    </header>
  );
}
