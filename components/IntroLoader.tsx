"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";
import { INTRO_KEY as KEY } from "@/lib/intro";

/**
 * Intro state lives on <html data-intro>: an inline script in layout sets "skip" before paint
 * when the intro was already seen this session or reduced motion is on (CSS hides it instantly);
 * "done" is set when it finishes, which plays the exit animation.
 */

const MIN_MS = 1500;
const MAX_MS = 2800;
const WORD = "RaktSetu";

function subscribeIntro(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro"] });
  return () => obs.disconnect();
}
const introDoneNow = () => ["done", "skip"].includes(document.documentElement.dataset.intro ?? "");

/** True once the intro has finished (or was skipped). Server render: false, so entrance animations wait. */
export function useIntroDone() {
  return useSyncExternalStore(subscribeIntro, introDoneNow, () => false);
}

const DROP = "M50 4 C50 4 14 48 14 74 a36 36 0 0 0 72 0 C86 48 50 4 50 4 Z";

export function IntroLoader() {
  const done = useIntroDone();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (introDoneNow()) return;
    const start = performance.now();
    let ready = false;
    let raf = 0;
    const finish = () => {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {}
      document.documentElement.dataset.intro = "done";
    };
    // Real readiness: fonts decoded and the page fully loaded, bounded by MIN/MAX so it never drags.
    const loaded = new Promise<void>((res) => (document.readyState === "complete" ? res() : addEventListener("load", () => res(), { once: true })));
    Promise.all([document.fonts?.ready, loaded]).then(() => (ready = true));

    let shown = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      // Ease towards 90% until ready, then to 100%.
      const target = ready && elapsed >= MIN_MS ? 100 : Math.min(90, (elapsed / MIN_MS) * 90);
      shown += (target - shown) * 0.12;
      if (elapsed >= MAX_MS) shown = 100;
      setProgress(Math.round(shown));
      if (shown >= 99.5) {
        setProgress(100);
        clearTimeout(hardStop);
        setTimeout(finish, 250);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // rAF pauses in background tabs; a plain timer guarantees the page is never left hidden.
    const hardStop = setTimeout(finish, MAX_MS + 400);
    const skip = (e: KeyboardEvent) => e.key === "Escape" && finish();
    addEventListener("keydown", skip);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(hardStop);
      removeEventListener("keydown", skip);
    };
  }, []);

  const skip = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    document.documentElement.dataset.intro = "done";
  };

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="intro"
          role="status"
          aria-label={`Loading RaktSetu, ${progress}%`}
          className="intro-overlay fixed inset-0 z-[200] grid place-items-center bg-[#07090f] text-white"
          initial={{ clipPath: "circle(150% at 50% 46%)" }}
          exit={{ clipPath: "circle(0% at 50% 46%)", transition: { duration: 0.75, ease: [0.76, 0, 0.24, 1] } }}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_28rem_at_50%_45%,rgb(225_29_72/0.28),transparent_70%)]" />

          <div className="relative flex flex-col items-center">
            {/* Drop that fills with rippling liquid as loading progresses. */}
            <motion.svg
              viewBox="0 0 100 112"
              className="h-36 w-32 drop-shadow-[0_20px_40px_rgb(225_29_72/0.45)] sm:h-44 sm:w-40"
              initial={{ y: -40, opacity: 0, scale: 0.6 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 160, damping: 12 }}
              aria-hidden
            >
              <defs>
                <clipPath id="intro-drop">
                  <path d={DROP} />
                </clipPath>
                <linearGradient id="intro-liquid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fb7185" />
                  <stop offset="1" stopColor="#9f1239" />
                </linearGradient>
              </defs>
              <path d={DROP} fill="rgb(255 255 255 / 0.04)" />
              <g clipPath="url(#intro-drop)">
                <g style={{ transform: `translateY(${112 - (progress / 100) * 104}px)`, transition: "transform 120ms linear" }}>
                  <path className="intro-wave" d="M-100 6 Q-75 -2 -50 6 T0 6 T50 6 T100 6 T150 6 T200 6 V140 H-100 Z" fill="url(#intro-liquid)" />
                  <path className="intro-wave intro-wave-back" d="M-100 8 Q-75 0 -50 8 T0 8 T50 8 T100 8 T150 8 T200 8 V140 H-100 Z" fill="#e11d48" opacity="0.45" />
                </g>
                <ellipse cx="34" cy="62" rx="5" ry="11" fill="white" opacity="0.35" transform="rotate(20 34 62)" />
              </g>
              <path d={DROP} fill="none" stroke="#fb7185" strokeWidth="1.5" strokeOpacity="0.8" />
            </motion.svg>

            <p aria-hidden className="mt-6 flex font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              {WORD.split("").map((ch, i) => (
                <motion.span
                  key={i}
                  className={i >= 4 ? "text-[#fb7185]" : undefined}
                  initial={{ opacity: 0, y: 24, rotateX: -90 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ delay: 0.25 + i * 0.06, type: "spring", stiffness: 200, damping: 16 }}
                >
                  {ch}
                </motion.span>
              ))}
            </p>
            <motion.p
              aria-hidden
              className="mt-2 text-xs font-semibold tracking-[0.3em] text-white/60 uppercase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              Connecting donors · Saving lives
            </motion.p>

            <svg aria-hidden viewBox="0 0 300 40" className="mt-6 h-8 w-64 text-[#fb7185]" fill="none">
              <path
                className="ecg-line"
                d="M0 20 H90 L100 20 L108 4 L118 36 L128 10 L136 20 H200 L208 20 L214 8 L220 32 L226 20 H300"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p aria-hidden className="mt-3 font-display text-sm font-semibold text-white/80 tabular-nums">
              {progress}%
            </p>
          </div>

          <button
            type="button"
            onClick={skip}
            className="absolute right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] min-h-11 rounded-xl px-4 text-sm font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            Skip intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
