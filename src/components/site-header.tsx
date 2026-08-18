"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, accessToken, logout, refreshToken } = useAuthStore();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("toursnest-theme");
    const preferDark =
      stored === "dark" ||
      (!stored && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(preferDark);
    document.documentElement.classList.toggle("dark", preferDark);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("toursnest-theme", next ? "dark" : "light");
  }

  async function onLogout() {
    try {
      if (refreshToken) await api.logout(refreshToken);
    } catch {
      /* ignore */
    }
    logout();
    router.push("/");
  }

  const nav = [
    { href: "/explore", label: "Explore" },
    ...(accessToken
      ? [
          { href: "/dashboard", label: "My Trips" },
          { href: "/notifications", label: "Alerts" },
          { href: "/profile", label: "Profile" },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ocean/10 bg-cream/80 backdrop-blur-xl dark:border-white/10 dark:bg-ocean-navy/85">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="font-display text-2xl font-800 tracking-tight text-ocean-navy dark:text-cream"
        >
          Tours Nest
        </Link>

        <nav className="hidden items-center gap-1 sm:flex sm:gap-2">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                pathname.startsWith(item.href)
                  ? "bg-ocean/10 text-ocean dark:bg-aquatic/15 dark:text-ocean-soft"
                  : "text-stone hover:text-ocean-navy dark:text-cream/60 dark:hover:text-cream"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl p-2 text-stone hover:bg-ocean/5 dark:hover:bg-white/10"
            aria-label="Toggle theme"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {accessToken ? (
            <div className="ml-1 flex items-center gap-2">
              <span className="hidden max-w-[10rem] truncate text-sm text-stone sm:inline dark:text-cream/70">
                {user?.profile.display_name || user?.email}
              </span>
              <button type="button" className="btn-secondary !py-2" onClick={onLogout}>
                Log out
              </button>
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-2">
              <Link href="/login" className="btn-secondary !py-2">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary !py-2">
                Sign up
              </Link>
            </div>
          )}
        </nav>

        <div className="flex items-center gap-1 sm:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl p-2 text-stone"
            aria-label="Toggle theme"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-xl p-2 text-ocean-navy dark:text-cream"
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-ocean/10 bg-cream-elev px-4 py-4 sm:hidden dark:border-white/10 dark:bg-night-soft">
          <div className="flex flex-col gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-3 text-sm font-semibold ${
                  pathname.startsWith(item.href)
                    ? "bg-ocean/10 text-ocean"
                    : "text-ocean-navy dark:text-cream"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {accessToken ? (
              <button
                type="button"
                className="btn-secondary mt-2 w-full"
                onClick={onLogout}
              >
                Log out
              </button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/login" className="btn-secondary text-center">
                  Log in
                </Link>
                <Link href="/signup" className="btn-primary text-center">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
