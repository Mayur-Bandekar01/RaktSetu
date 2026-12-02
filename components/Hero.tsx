"use client";

import { animate, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Droplet, HandHeart, Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import useSWR from "swr";
import type { Stats } from "@/lib/types";
import { useAppState } from "./AppState";
import { useIntroDone } from "./IntroLoader";

function Counter({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString("en-IN"));
  useEffect(() => {
    const controls = animate(mv, value, { duration: reduce ? 0 : 0.9, ease: "easeOut" });
    return () => controls.stop();
  }, [mv, value, reduce]);
  return <motion.span>{text}</motion.span>;
}

const STATS: { key: keyof Stats; label: string; tone: string }[] = [
  { key: "donors", label: "Registered donors", tone: "text-fg" },
  { key: "available", label: "Available now", tone: "text-ok" },
  { key: "openRequests", label: "Open requests", tone: "text-primary-text" },
  { key: "cities", label: "Cities covered", tone: "text-fg" },
];

// three.js loads in its own chunk after the page is interactive; it never blocks first paint.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

const HEADLINE: { text: string; accent?: boolean }[] = [
  { text: "Find" }, { text: "a" }, { text: "blood" }, { text: "donor" },
  { text: "near", accent: true }, { text: "you,", accent: true }, { text: "in" }, { text: "minutes." },
];

export function Hero() {
  const { setRequestFormOpen } = useAppState();
  const { data } = useSWR<Stats>("/api/stats");
  const reduce = useReducedMotion();
  const play = useIntroDone();
  const [noWebgl, setNoWebgl] = useState(false);
  const onFail = useCallback(() => setNoWebgl(true), []);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.9], [1, reduce ? 1 : 0.2]);

  return (
    <section ref={ref} aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_80%_0%,var(--glow),transparent)]" />
      <div className="container-x grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:py-20">
        <motion.div style={{ y: textY, opacity: textOpacity }}>
          <motion.p className="eyebrow" initial={reduce ? false : { opacity: 0, y: 10 }} animate={play ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.4 }}>
            <Droplet aria-hidden className="size-3.5" /> Neighbourhood blood donor network
          </motion.p>
          <h1
            id="hero-title"
            className="mt-3 font-display text-[2.6rem] leading-[1.02] font-extrabold tracking-tight text-balance [perspective:800px] sm:text-6xl lg:text-7xl"
          >
            {HEADLINE.map((w, i) => (
              <motion.span
                key={i}
                className={`inline-block origin-bottom ${w.accent ? "text-3d text-primary-text" : ""}`}
                initial={reduce ? false : { opacity: 0, y: "0.6em", rotateX: -85 }}
                animate={play ? { opacity: 1, y: 0, rotateX: 0 } : undefined}
                transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.15 + i * 0.07 }}
              >
                {w.text}
                {i < HEADLINE.length - 1 && " "}
              </motion.span>
            ))}
          </h1>
          <motion.p className="mt-5 max-w-xl text-lg text-muted" initial={reduce ? false : { opacity: 0, y: 12 }} animate={play ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.5, delay: 0.75 }}>
            Search nearby donors by blood group and area, post an urgent request, and reach emergency help, all from one page.
          </motion.p>
          <motion.div className="mt-7 flex flex-col gap-3 sm:flex-row" initial={reduce ? false : { opacity: 0, y: 12 }} animate={play ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.5, delay: 0.9 }}>
            <a href="#donors" className="btn btn-primary px-6 text-base">
              <Search aria-hidden className="size-5" /> Find a donor
            </a>
            <a href="#requests" onClick={() => setRequestFormOpen(true)} className="btn btn-secondary px-6 text-base">
              <HandHeart aria-hidden className="size-5" /> Request blood
            </a>
          </motion.div>

          <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {STATS.map(({ key, label, tone }) => (
              <div key={key} className="glass px-4 py-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className={`font-display text-3xl font-bold tabular-nums ${tone}`}>
                  {data ? <Counter value={data[key]} /> : <span className="skeleton inline-block h-8 w-12 align-middle" />}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        {!noWebgl ? (
          <div aria-hidden className="relative -mx-4 h-72 sm:h-96 lg:mx-0 lg:h-[36rem]">
            <div className="pointer-events-none absolute inset-[15%] rounded-full bg-primary/25 blur-3xl" />
            <HeroScene onFail={onFail} />
          </div>
        ) : (
        <motion.div
          aria-hidden
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="glass-strong relative hidden p-8 lg:block"
        >
          <div className="flex items-center gap-4">
            <span className="animate-heartbeat grid size-16 place-items-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
              <Droplet className="size-8" fill="currentColor" />
            </span>
            <div>
              <p className="font-display text-xl font-bold">Blood can’t be manufactured</p>
              <p className="text-sm text-muted">It only comes from donors like you.</p>
            </div>
          </div>
          <svg viewBox="0 0 300 60" className="mt-8 h-16 w-full text-primary" fill="none">
            <path
              className="ecg-line"
              d="M0 30 H80 L92 30 L100 10 L110 52 L120 18 L128 30 H190 L200 30 L208 14 L216 46 L224 30 H300"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-elev p-3">
              <p className="font-display text-2xl font-bold text-primary-text">O-</p>
              <p className="text-muted">can give to every group</p>
            </div>
            <div className="rounded-xl bg-elev p-3">
              <p className="font-display text-2xl font-bold text-primary-text">AB+</p>
              <p className="text-muted">can receive from every group</p>
            </div>
          </div>
        </motion.div>
        )}
      </div>
    </section>
  );
}
