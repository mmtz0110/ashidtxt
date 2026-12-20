"use client";

import { useEffect, useState } from "react";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const article = document.getElementById("reading-article");
        if (!article) return;
        const articleTop = article.getBoundingClientRect().top + window.scrollY;
        const articleHeight = article.offsetHeight;
        const scrollRange = articleHeight - window.innerHeight;
        const progress = scrollRange > 0
          ? ((window.scrollY - articleTop) / scrollRange) * 100
          : window.scrollY >= articleTop ? 100 : 0;
        setProgress(Math.max(0, Math.min(100, progress)));
      });
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    const article = document.getElementById("reading-article");
    const observer = article ? new ResizeObserver(updateProgress) : null;
    if (article && observer) observer.observe(article);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      observer?.disconnect();
    };
  }, []);

  return (
    <div
      aria-label="Progres membaca"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(progress)}
      className="fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
      role="progressbar"
    >
      <div
        className="h-full bg-[var(--accent)] transition-[width] duration-100"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
