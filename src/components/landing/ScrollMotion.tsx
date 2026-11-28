"use client";

import { useEffect, useRef, type ReactNode } from "react";

function useScrollProgress(cb: (p: number, el: HTMLElement) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const cbRef = useRef(cb);
  useEffect(() => {
    cbRef.current = cb;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cbRef.current(1, el);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the element's top enters the bottom of the screen, 1 when its middle reaches the middle.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh / 2 + r.height / 2)));
      cbRef.current(p, el);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return ref;
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** The product shot lies back in 3D and stands up as it scrolls into view. */
export function TiltIn({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const ref = useScrollProgress((p) => {
    const e = ease(p);
    if (inner.current) {
      inner.current.style.transform = `rotateX(${(1 - e) * 32}deg) scale(${0.86 + 0.14 * e}) translateY(${(1 - e) * 60}px)`;
      inner.current.style.opacity = String(0.35 + 0.65 * e);
    }
  });
  return (
    <div ref={ref} style={{ perspective: "1400px" }}>
      <div
        ref={inner}
        className="origin-bottom will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {children}
      </div>
    </div>
  );
}

/** Three phones that drift at different speeds and turn towards you. */
export function PhoneTrio({ phones }: { phones: { src: string; label: string; alt: string }[] }) {
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const ref = useScrollProgress((p) => {
    const e = ease(p);
    const conf = [
      { ry: 22, y: 140, x: 40 },
      { ry: 0, y: 220, x: 0 },
      { ry: -22, y: 140, x: -40 },
    ];
    items.current.forEach((el, i) => {
      if (!el) return;
      const c = conf[i];
      el.style.transform = `translate3d(${(1 - e) * c.x}px, ${(1 - e) * c.y}px, 0) rotateY(${(1 - e) * c.ry + (i - 1) * -8 * e}deg)`;
      el.style.opacity = String(0.2 + 0.8 * e);
    });
  });
  return (
    <div
      ref={ref}
      className="flex items-end justify-center gap-3 sm:gap-8"
      style={{ perspective: "1600px" }}
    >
      {phones.map((ph, i) => (
        <div
          key={ph.src}
          ref={(el) => {
            items.current[i] = el;
          }}
          className={i === 1 ? "w-[38%] max-w-[270px] sm:-mb-6" : "w-[30%] max-w-[230px]"}
          style={{ willChange: "transform" }}
        >
          <div className="rounded-[2.2rem] bg-[#0f172a] p-[7px] shadow-[0_40px_80px_-20px_rgb(15_23_42/0.55)] ring-1 ring-white/10">
            <div className="overflow-hidden rounded-[1.8rem] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ph.src}
                alt={ph.alt}
                width={390}
                height={844}
                className="block h-auto w-full"
              />
            </div>
          </div>
          <p className="mt-4 text-center text-sm font-semibold text-gray-12">{ph.label}</p>
        </div>
      ))}
    </div>
  );
}
