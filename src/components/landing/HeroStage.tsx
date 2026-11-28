"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Wordmark } from "@/components/Brand";
import { TABLES, type SceneInput, type TableState } from "./sceneData";

// three.js only loads in the browser, after the page itself has painted.
const RestaurantScene = dynamic(() => import("./RestaurantScene"), { ssr: false });

/** What the page says at each camera stop. The camera has one stop per beat. */
const BEATS = [
  {
    kicker: "Nobody queues just to order",
    title: "Nobody queues just to order.",
    body: "Guests scan the QR on their table and order from their phone. It goes straight to the kitchen.",
  },
  {
    kicker: "Less running for your waiters",
    title: "Less running for your waiters.",
    body: "Orders, bill requests and waiter calls land on one board, so staff walk only to the table that needs them.",
  },
  {
    kicker: "Honest waits",
    title: "The wait you quote is the wait they get.",
    body: "Mezbaan learns how long meals take in your restaurant, so the host knows when every table will be free.",
  },
  {
    kicker: "One screen",
    title: "From above, the room is your host stand.",
    body: "Seat, book and turn every table from one live screen. Double bookings are impossible.",
  },
];
const STOPS = BEATS.length + 1;
const TICK_MS = 2600;

function clamp(v: number, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function HeroStage({ demoSlug }: { demoSlug: string | null }) {
  const section = useRef<HTMLElement>(null);
  const input = useRef<SceneInput>({ progress: 0, px: 0, py: 0 });
  const hero = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLDivElement | null)[]>([]);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const cue = useRef<HTMLDivElement>(null);

  const [env, setEnv] = useState<{
    gl: boolean;
    reduced: boolean;
    rich: boolean;
    wide: boolean;
  } | null>(null);
  const [active, setActive] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.innerWidth >= 1024;
    const rich = window.innerWidth >= 900 && (navigator.hardwareConcurrency ?? 4) >= 4;
    // Decided once, after mount, so the server and first client render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnv({ gl: hasWebGL(), reduced, rich, wide });
  }, []);

  // The tables change state on their own, like a real evening.
  useEffect(() => {
    if (!env || env.reduced || !active) return;
    const id = setInterval(() => setTick((t) => t + 1), TICK_MS);
    return () => clearInterval(id);
  }, [env, active]);

  // Scroll drives the camera and the words; the pointer adds a little parallax.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = clamp(-r.top / Math.max(1, span));
      input.current.progress = p;

      const seg = 1 / (STOPS - 1);
      if (hero.current) {
        const o = clamp(1 - (p - 0.03) / (seg * 0.4));
        hero.current.style.opacity = String(o);
        hero.current.style.transform = `translateY(${(1 - o) * -24}px)`;
        hero.current.style.pointerEvents = o > 0.5 ? "auto" : "none";
      }
      if (cue.current) cue.current.style.opacity = String(clamp(1 - p / 0.04));
      beats.current.forEach((b, i) => {
        if (!b) return;
        const center = (i + 1) * seg;
        const last = i === BEATS.length - 1;
        const d = last && p > center ? 0 : Math.abs(p - center);
        const o = clamp(1 - (d - seg * 0.12) / (seg * 0.3));
        b.style.opacity = String(o);
        b.style.transform = `translateY(${(p < center ? 1 : -1) * (1 - o) * 28}px)`;
        b.style.visibility = o < 0.01 ? "hidden" : "visible";
      });
      const at = Math.round(p * (STOPS - 1));
      dots.current.forEach((d, i) => d?.setAttribute("data-on", String(i === at)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      input.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      input.current.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onPointer, { passive: true });
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), {
      rootMargin: "100px",
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
      io.disconnect();
    };
  }, []);

  const states: TableState[] = TABLES.map((t) => t.cycle[tick % t.cycle.length]);
  const jump = (i: number) => {
    const el = section.current;
    if (!el) return;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + (span * i) / (STOPS - 1), behavior: "smooth" });
  };

  return (
    <section ref={section} className="relative bg-[#0b1430]" style={{ height: `${STOPS * 85}vh` }}>
      <div className="sticky top-0 h-dvh overflow-hidden text-white">
        {/* The 3D room, or a still of the product where WebGL is missing. */}
        <div className="absolute inset-0">
          {env?.gl ? (
            <RestaurantScene
              input={input}
              states={states}
              shift={env.wide}
              reduced={env.reduced}
              active={active}
              rich={env.rich}
            />
          ) : env ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/screens/host-floor.jpg"
              alt=""
              className="h-full w-full object-cover object-left-top opacity-40"
            />
          ) : null}
        </div>

        {/* A soft vignette, then shade behind the words so they read over the room. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_70%_at_60%_50%,transparent_55%,rgb(11_20_48/0.75)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(11_20_48/0.92)_0%,rgb(11_20_48/0.6)_32%,transparent_62%)] max-lg:bg-[linear-gradient(0deg,rgb(11_20_48/0.95)_0%,rgb(11_20_48/0.7)_38%,transparent_70%)]"
        />

        <header className="absolute inset-x-0 top-0 z-20">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
            <Link href="/" aria-label="Mezbaan home">
              <Wordmark className="text-lg text-white" onDark />
            </Link>
            <Link
              href="/login"
              className="flex min-h-10 items-center rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-white/20"
            >
              Staff sign in
            </Link>
          </div>
        </header>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl items-center px-5 sm:px-8 max-lg:items-end max-lg:pb-16">
          {/* Beat 0: the promise. */}
          <div ref={hero} className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85 ring-1 ring-white/15 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-tangerine-7" />
              Front of house, rebuilt for restaurants
            </p>
            <h1 className="mt-5 text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Fill every table.
            </h1>
            <p className="mt-5 max-w-md text-base text-pretty text-white/75 sm:text-lg">
              Mezbaan runs the door, the floor and the table from one live screen. Guests need
              nothing but their phone.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="group flex min-h-12 items-center gap-2 rounded-full bg-tangerine-9 px-6 font-semibold text-white shadow-lg shadow-tangerine-9/30 hover:bg-tangerine-10"
              >
                Open the live demo
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              {demoSlug && (
                <Link
                  href={`/r/${demoSlug}/reserve`}
                  className="flex min-h-12 items-center rounded-full px-6 font-semibold text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/10"
                >
                  Book as a guest
                </Link>
              )}
            </div>
          </div>

          {/* Beats 1 to 4: one idea per camera stop. */}
          {BEATS.map((b, i) => (
            <div
              key={b.title}
              ref={(el) => {
                beats.current[i] = el;
              }}
              className="invisible absolute max-w-lg opacity-0 lg:max-w-xl"
              aria-hidden={false}
            >
              <p className="text-sm font-semibold tracking-wide text-tangerine-7">
                0{i + 1} · {b.kicker}
              </p>
              <h2 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                {b.title}
              </h2>
              <p className="mt-4 max-w-md text-base text-pretty text-white/75 sm:text-lg">
                {b.body}
              </p>
            </div>
          ))}
        </div>

        {/* Where you are in the story; tap to jump. */}
        <nav
          aria-label="Story"
          className="absolute top-1/2 right-5 z-20 hidden -translate-y-1/2 flex-col gap-3 sm:flex"
        >
          {Array.from({ length: STOPS }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => jump(i)}
              aria-label={i === 0 ? "Back to the top" : BEATS[i - 1].kicker}
              className="group flex h-5 w-5 items-center justify-center"
            >
              <span
                ref={(el) => {
                  dots.current[i] = el;
                }}
                data-on={i === 0}
                className="h-1.5 w-1.5 rounded-full bg-white/35 transition-all group-hover:bg-white/70 data-[on=true]:h-5 data-[on=true]:bg-white"
              />
            </button>
          ))}
        </nav>

        <div
          ref={cue}
          aria-hidden="true"
          className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-xs font-medium text-white/60 max-lg:hidden"
        >
          Scroll to walk through a service
          <ChevronDown className="size-4 animate-bounce motion-reduce:animate-none" />
        </div>
      </div>
    </section>
  );
}
