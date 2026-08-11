"use client";

import { useEffect, useState } from "react";

export default function ThemeControls() {
  const [dark, setDark] = useState(false);
  const [reading, setReading] = useState(false);

  // İlk yüklemede html üzerindeki sınıflardan mevcut durumu oku
  useEffect(() => {
    const root = document.documentElement;
    setDark(root.classList.contains("dark"));
    setReading(root.classList.contains("reading"));
  }, []);

  function toggleDark() {
    const root = document.documentElement;
    const next = !dark;
    root.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  }

  function toggleReading() {
    const root = document.documentElement;
    const next = !reading;
    root.classList.toggle("reading", next);
    localStorage.setItem("reading", next ? "1" : "0");
    setReading(next);
  }

  return (
    <>
      {/* Mavi ışık filtresi katmanı (opaklık doğrudan burada) */}
      <div
        className="reading-overlay"
        aria-hidden
        style={{ opacity: reading ? 0.16 : 0 }}
      />

      {/* Yüzen kontroller (sağ alt) */}
      <div className="fixed bottom-4 right-4 z-[2147483001] flex gap-2">
        <button
          onClick={toggleReading}
          title="Okuma modu (mavi ışık filtresi)"
          aria-pressed={reading}
          className={`flex h-11 w-11 items-center justify-center rounded-full text-lg shadow-lg ring-1 transition ${
            reading
              ? "bg-amber-500 text-white ring-amber-600"
              : "bg-white text-gray-700 ring-gray-200 hover:bg-gray-50 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700"
          }`}
        >
          {reading ? "🌙" : "📖"}
        </button>
        <button
          onClick={toggleDark}
          title="Karanlık / aydınlık tema"
          aria-pressed={dark}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-lg text-gray-700 shadow-lg ring-1 ring-gray-200 transition hover:bg-gray-50 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700"
        >
          {dark ? "☀️" : "🌛"}
        </button>
      </div>
    </>
  );
}
