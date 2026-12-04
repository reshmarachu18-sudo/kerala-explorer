
import Link from "next/link";
import Image from "next/image";

// Quick Links
const quickLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Destinations", href: "/destination" },
  { label: "Contact Us", href: "/contact" },
];

// Destinations
const destinations = [
  { label: "Alleppey", href: "/destination" },
  { label: "Munnar", href: "/destination" },
  { label: "Wayanad", href: "/destination" },
  { label: "Varkala", href: "/destination" },
  { label: "Thekkady", href: "/destination" },
  { label: "Athirappilly", href: "/destination" },
];

// Experiences
const experiences = [
  { label: "Backwater Cruises", href: "/destination" },
  { label: "Hill Stations", href: "/destination" },
  { label: "Wildlife & Nature", href: "/destination" },
  { label: "Beaches", href: "/destination" },
  { label: "Culture & Heritage", href: "/destination" },
  { label: "Adventure Tourism", href: "/destination" },
];

// Explore
const explore = [
  { label: "Travel Guide", href: "/destination" },
  { label: "Popular Places", href: "/destination" },
  { label: "Things to Do", href: "/destination" },
  { label: "Kerala Tourism", href: "/destination" },
  { label: "Plan Your Trip", href: "/contact" },
];

const footerLinkClass =
  "text-[13px] text-gray-500 transition-colors duration-300 hover:text-[#A27C45]";

const socialLinkClass =
  "flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 text-[#242424] transition-all duration-300 hover:border-[#A27C45] hover:bg-[#A27C45] hover:text-white";

export default function Footer() {
  return (
    <footer className="w-full bg-white text-[#242424]">

      {/* TOP BRAND BAR */}
      <div className="border-b border-gray-200">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 py-8 md:flex-row md:items-center md:justify-between lg:px-12">

          {/* Logo */}
          <Link
            href="/"
            className="flex w-fit items-center gap-3"
          >
            <Image
              src="/logo.png"
              alt="Kerala Explorer Logo"
              width={50}
              height={50}
              className="h-12 w-12 object-contain"
            />

            <div className="flex flex-col leading-tight">
              <span className="text-2xl font-extrabold tracking-tight text-[#242424]">
                KERALA
              </span>

              <span className="text-[11px] font-bold tracking-[3px] text-[#A27C45]">
                EXPLORER
              </span>
            </div>
          </Link>

          {/* Plan Your Trip */}
          <Link
            href="/contact"
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#242424] px-6 py-3 text-xs font-semibold text-white transition-colors duration-300 hover:bg-[#A27C45]"
          >
            Plan Your Kerala Trip
            <span aria-hidden="true" className="text-base">
              ↗
            </span>
          </Link>

        </div>
      </div>

      {/* MAIN FOOTER */}
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">

        {/* LEFT NAVIGATION AREA */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 px-6 py-12 sm:grid-cols-4 lg:px-12 lg:py-14">

          {/* Quick Links */}
          <div>
            <h3 className="mb-6 text-sm font-bold text-[#222222]">
              Quick Links
            </h3>

            <ul className="space-y-4">
              {quickLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={footerLinkClass}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Destinations */}
          <div>
            <h3 className="mb-6 text-sm font-bold text-[#222222]">
              Destinations
            </h3>

            <ul className="space-y-4">
              {destinations.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={footerLinkClass}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Experiences */}
          <div>
            <h3 className="mb-6 text-sm font-bold text-[#222222]">
              Experiences
            </h3>

            <ul className="space-y-4">
              {experiences.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={footerLinkClass}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h3 className="mb-6 text-sm font-bold text-[#222222]">
              Explore
            </h3>

            <ul className="space-y-4">
              {explore.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={footerLinkClass}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* RIGHT JOIN SECTION */}
        <div className="border-t border-gray-200 px-8 py-12 lg:border-l lg:border-t-0 lg:px-10 lg:py-14">

          <h3 className="mb-5 text-center text-base font-bold text-[#222222]">
            Join Kerala Explorer
          </h3>

          <p className="mx-auto mb-8 max-w-[270px] text-center text-[13px] leading-6 text-gray-500">
            Discover incredible destinations, travel inspiration,
            and unforgettable experiences across God&apos;s Own Country.
          </p>

          {/* Authentication Buttons */}
          <div className="flex flex-col gap-3">

            <Link
              href="/sign-up"
              className="flex w-full items-center justify-center rounded-full bg-[#A27C45] px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:bg-[#876537]"
            >
              Join Now
            </Link>

            <Link
              href="/sign-in"
              className="flex w-full items-center justify-center rounded-full border border-[#242424] px-6 py-3 text-sm font-semibold text-[#242424] transition-all duration-300 hover:bg-[#242424] hover:text-white"
            >
              Sign In
            </Link>

          </div>

          {/* SOCIAL MEDIA ICONS */}
          <div className="mt-9 flex items-center justify-center gap-3">

            {/* Facebook */}
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className={socialLinkClass}
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.23.19 2.23.19v2.46h-1.26c-1.24 0-1.62.77-1.62 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
              </svg>
            </a>

            {/* Instagram */}
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className={socialLinkClass}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                <rect
                  x="2"
                  y="2"
                  width="20"
                  height="20"
                  rx="5"
                />
                <circle cx="12" cy="12" r="4.5" />
                <circle
                  cx="18"
                  cy="6"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            </a>

            {/* YouTube */}
            <a
              href="https://www.youtube.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className={socialLinkClass}
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-[20px] w-[20px]"
                aria-hidden="true"
              >
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4L16 12l-6.4 3.6Z" />
              </svg>
            </a>

          </div>

        </div>
        {/* END RIGHT JOIN SECTION */}

      </div>
      {/* END MAIN FOOTER */}

      {/* BOTTOM COPYRIGHT BAR */}
      <div className="border-t border-gray-200">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-6 py-7 md:flex-row md:items-center md:justify-between lg:px-12">

          {/* Legal Links and Copyright */}
          <div className="flex flex-col gap-3">

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">

              <Link
                href="/contact"
                className="inline-block py-0.5 transition-colors hover:text-[#A27C45]"
              >
                Contact
              </Link>

              <Link
                href="/about"
                className="inline-block py-0.5 transition-colors hover:text-[#A27C45]"
              >
                About Us
              </Link>

              <Link
                href="/privacy-policy"
                className="inline-block py-0.5 transition-colors hover:text-[#A27C45]"
              >
                Privacy Policy
              </Link>

              <Link
                href="/terms"
                className="inline-block py-0.5 transition-colors hover:text-[#A27C45]"
              >
                Terms of Use
              </Link>

              <Link
                href="/demo-admin"
                className="inline-block py-0.5 font-medium text-[#14291c] transition-colors hover:text-[#A27C45]"
              >
                Explore Admin Demo
              </Link>

            </div>

            <p className="text-xs text-gray-400">
              © 2026 Kerala Explorer. All rights reserved.
            </p>

          </div>

          {/* Bottom Right Text */}
          <p className="hidden text-xs text-gray-400 md:block">
            God&apos;s Own Country · Travel Guide
          </p>
        </div>
      </div>

    </footer>
  );
}
