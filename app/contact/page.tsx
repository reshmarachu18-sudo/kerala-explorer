
"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";

export default function ContactPage() {
  const prefersReducedMotion = useReducedMotion();
 
const [submitted, setSubmitted] = useState(false);
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");

const handleSubmit = async (
  e: FormEvent<HTMLFormElement>
) => {
  e.preventDefault();

  setLoading(true);
  setSubmitted(false);
  setError("");

  const form = e.currentTarget;
  const formData = new FormData(form);

  const data = {
    firstName: String(formData.get("firstName") || ""),
    lastName: String(formData.get("lastName") || ""),
    email: String(formData.get("email") || ""),
    message: String(formData.get("message") || ""),
  };

  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to send message");
    }

    setSubmitted(true);
    form.reset();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong. Please try again."
    );
  } finally {
    setLoading(false);
  }
};


  const inputClass =
    "w-full rounded-none border border-[#8C8985] bg-transparent px-3 py-3 text-sm text-[#242424] outline-none transition-colors focus:border-[#A27C45] focus:ring-1 focus:ring-[#A27C45]";

  return (
    <main className="bg-white text-[#242424]">

      {/* ================= HERO SECTION ================= */}
      <section className="relative flex min-h-[440px] items-center justify-center overflow-hidden px-5 pb-16 pt-28 sm:min-h-[560px] sm:py-32 md:min-h-[650px]">

        {/* Animated Background */}
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1 }}
          animate={prefersReducedMotion ? { scale: 1 } : { scale: 1.1 }}
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: 16,
                  ease: "linear",
                  repeat: Infinity,
                  repeatType: "reverse",
                }
          }
        >
          <Image
            src="/contactt-us.jpg"
            alt="Contact Kerala Explorer"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </motion.div>

        {/* Overlay */}
        <div className="absolute inset-0 bg-black/45" />

        {/* Bottom Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />

        {/* Hero Content */}
        <div className="relative z-10 mx-auto max-w-4xl text-center">

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mb-6 text-xs font-semibold uppercase tracking-[5px] text-[#E8C99C] sm:text-sm"
          >
            Kerala Explorer
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              delay: 0.4,
              ease: "easeOut",
            }}
            className="font-serif text-[clamp(2.35rem,8vw,4.5rem)] font-normal leading-tight text-white"
          >
            Get in{" "}
            <span className="italic text-[#E8C99C]">
              Touch
            </span>
          </motion.h1>

          {/* Gold Line */}
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 75, opacity: 1 }}
            transition={{ duration: 1, delay: 1 }}
            className="mx-auto mt-7 h-[2px] bg-[#A27C45]"
          />

          <motion.p
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.8 }}
            className="mx-auto mt-8 max-w-xl text-base leading-8 text-white/90 sm:text-lg"
          >
            Have a question, need travel inspiration, or want to
            explore something extraordinary? We&apos;d love to
            hear from you.
          </motion.p>

        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 8, 0] }}
          transition={{
            opacity: { duration: 1, delay: 1.5 },
            y: {
              duration: 2.2,
              repeat: Infinity,
              ease: "easeInOut",
            },
          }}
          className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2"
        >
          <div className="flex h-10 w-6 items-start justify-center rounded-full border border-white/70 p-2">
            <div className="h-2 w-1 rounded-full bg-white" />
          </div>
        </motion.div>

      </section>

      {/* ================= CONTACT SECTION ================= */}
      <section className="bg-[#F8F5F2] px-5 py-16 sm:px-10 md:py-28 lg:py-36">

        <div className="mx-auto grid max-w-[1050px] grid-cols-1 gap-12 sm:gap-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-24">

          {/* ================= LEFT CONTENT ================= */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="flex min-w-0 flex-col"
          >

            <h2 className="font-serif text-[clamp(2rem,7vw,3.5rem)] font-normal leading-tight text-[#9B552B]">
              Get in Touch
            </h2>

            <p className="mt-7 font-serif text-xl text-[#6F432E]">
              We&apos;d love to hear from you!
            </p>

            <p className="mt-8 max-w-[310px] text-sm leading-8 text-[#77716D]">
              If you have any enquiries about Kerala destinations,
              travel experiences, or just want to say hello,
              please use the contact form.
            </p>

            {/* CONTACT INFORMATION */}
            <div className="mt-16 space-y-6 lg:mt-auto lg:pt-20">

              {/* EMAIL */}
              <a
                href="mailto:your-email@example.com"
                className="group flex w-fit items-center gap-5"
                aria-label="Send us an email"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-6 w-6 shrink-0 text-[#242424] transition-colors group-hover:text-[#A27C45]"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="14"
                    rx="1"
                  />
                  <path d="m3 6 9 7 9-7" />
                </svg>

                <span className="break-all text-sm text-[#55504D] underline underline-offset-4 transition-colors group-hover:text-[#A27C45]">
                  your-email@example.com
                </span>
              </a>

              {/* PHONE */}
              <a
                href="tel:+91XXXXXXXXXX"
                className="group flex w-fit items-center gap-5"
                aria-label="Call us"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-6 w-6 shrink-0 text-[#242424] transition-colors group-hover:text-[#A27C45]"
                  aria-hidden="true"
                >
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.8L8.1 11a16 16 0 0 0 4.9 4.9l1.5-1.9a2 2 0 0 1 1.8-.6l3 .5a2 2 0 0 1 1.7 2Z" />
                </svg>

                <span className="text-sm text-[#55504D] transition-colors group-hover:text-[#A27C45]">
                  +91 XXXXXXXXXX
                </span>
              </a>

              {/* LOCATION */}
              <a
                href="https://www.google.com/maps/search/?api=1&query=Kerala%2C%20India"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-fit items-center gap-5"
                aria-label="View our location on Google Maps"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-6 w-6 shrink-0 text-[#242424] transition-colors group-hover:text-[#A27C45]"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>

                <span className="text-sm text-[#55504D] underline-offset-4 transition-colors group-hover:text-[#A27C45] group-hover:underline">
                  Kerala, India
                </span>
              </a>

              {/* SOCIAL MEDIA */}
              <div className="flex items-center gap-5 pt-3">

                <span className="text-xs font-semibold uppercase tracking-[2px] text-[#77716D]">
                  Follow Us
                </span>

                <div className="flex items-center gap-4">

                  {/* INSTAGRAM */}
                  <a
                    href="https://www.instagram.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="text-[#242424] transition-colors hover:text-[#A27C45]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-5 w-5"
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

                  {/* FACEBOOK */}
                  <a
                    href="https://www.facebook.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="text-[#242424] transition-colors hover:text-[#A27C45]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.23.19 2.23.19v2.46h-1.26c-1.24 0-1.62.77-1.62 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
                    </svg>
                  </a>

                  {/* YOUTUBE */}
                  <a
                    href="https://www.youtube.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="text-[#242424] transition-colors hover:text-[#A27C45]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-6 w-6"
                      aria-hidden="true"
                    >
                      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4L16 12l-6.4 3.6Z" />
                    </svg>
                  </a>

                </div>
              </div>

            </div>
            {/* END CONTACT INFORMATION */}

          </motion.div>
          {/* END LEFT CONTENT */}

          {/* ================= RIGHT CONTACT FORM ================= */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="lg:pt-20"
          >

            <form
              onSubmit={handleSubmit}
              onChange={() => setSubmitted(false)}
              className="space-y-5"
            >

              {/* FIRST NAME / LAST NAME */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-2 block text-xs text-[#4F4B48]"
                  >
                    First Name *
                  </label>

                  <input
                    id="firstName"
                    type="text"
                    name="firstName"
                    required
                    autoComplete="given-name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-2 block text-xs text-[#4F4B48]"
                  >
                    Last Name
                  </label>

                  <input
                    id="lastName"
                    type="text"
                    name="lastName"
                    autoComplete="family-name"
                    className={inputClass}
                  />
                </div>

              </div>

              {/* EMAIL */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-xs text-[#4F4B48]"
                >
                  Email *
                </label>

                <input
                  id="email"
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  className={inputClass}
                />
              </div>

              {/* MESSAGE */}
              <div>
                <label
                  htmlFor="message"
                  className="mb-2 block text-xs text-[#4F4B48]"
                >
                  Message *
                </label>

                <textarea
                  id="message"
                  name="message"
                  required
                  rows={5}
                  className={`${inputClass} min-h-[150px] resize-y`}
                />
              </div>

              {/* SUBMIT */}
              <div className="flex justify-end">
                <button
  type="submit"
  disabled={loading}
  className="min-w-[125px] bg-[#A27C45] px-8 py-3 text-sm font-medium text-white transition-colors duration-300 hover:bg-[#866537] disabled:cursor-not-allowed disabled:opacity-60"
>
  {loading ? "Sending..." : "Send"}
</button>
              </div>

              
{submitted && (
  <p role="status" className="text-sm text-green-700">
    Thank you! Your message has been sent successfully.
  </p>
)}

{error && (
  <p role="alert" className="text-sm text-red-600">
    {error}
  </p>
)}

            </form>

          </motion.div>
          {/* END RIGHT CONTACT FORM */}

        </div>
        {/* END GRID */}

      </section>
      {/* END CONTACT SECTION */}

    </main>
  );
}
