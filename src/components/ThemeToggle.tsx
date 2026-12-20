"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  useEffect(() => {
    try {
      if (localStorage.getItem("ashidtxt-theme") === "dark") {
        document.documentElement.classList.add("dark");
      }
    } catch {
      return;
    }
  }, []);

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("ashidtxt-theme", isDark ? "dark" : "light");
    } catch {
      return;
    }
  }

  return (
    <button
      aria-label="Ganti tema"
      className="grid size-11 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
      onClick={toggleTheme}
      title="Ganti tema"
      type="button"
    >
      <Moon aria-hidden="true" className="dark:hidden" size={18} />
      <Sun aria-hidden="true" className="hidden dark:block" size={18} />
    </button>
  );
}