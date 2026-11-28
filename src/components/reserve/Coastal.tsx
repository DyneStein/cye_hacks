import type { CSSProperties, ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shared pieces of the guest booking pages, in dish.ly's navy and neutral
 * palette (globals.css).
 */

export function CoastalShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("flex min-h-dvh flex-1 flex-col bg-background", className)}>
      {children}
    </main>
  );
}

/**
 * Deep navy band with the restaurant's name in white, a faint dot grid and
 * a warm glow behind it. Pure CSS and SVG: no image request, no motion.
 */
export function WaveHeader({
  eyebrow,
  title,
  logoUrl,
  compact = false,
  art,
  children,
}: {
  eyebrow?: string;
  title: string;
  logoUrl?: string | null;
  compact?: boolean;
  /** Decorative layer to the right of the title (e.g. the 3D table). */
  art?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header
      className="relative overflow-hidden bg-brand-9 text-white"
      style={
        {
          // Text inside the band reads light, whatever class it carries.
          "--gray-12": "#ffffff",
          "--gray-11": "rgb(255 255 255 / 0.78)",
        } as CSSProperties
      }
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: "radial-gradient(rgb(255 255 255) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
          maskImage: "linear-gradient(to bottom, black, transparent 85%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -top-24 right-[-10%] h-72 w-72 rounded-full bg-tangerine-9 opacity-25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 left-[-10%] h-72 w-96 rounded-full bg-brand-7 opacity-30 blur-3xl"
      />
      {art}
      <div
        className={cn(
          "relative mx-auto flex w-full max-w-md flex-col px-5",
          compact ? "pt-5 pb-20" : "pt-8 pb-32",
        )}
      >
        <div className="flex items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-8 w-8 rounded-lg object-cover" />
          ) : (
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-tangerine-8" />
          )}
          {eyebrow && (
            <p className="text-xs font-semibold tracking-wider text-gray-11 uppercase">{eyebrow}</p>
          )}
        </div>
        <h1
          className={cn(
            "mt-3 leading-[1.05] font-semibold tracking-tight text-balance text-gray-12",
            compact ? "text-3xl" : "text-4xl sm:text-5xl",
          )}
        >
          {title}
        </h1>
        {children}
      </div>
    </header>
  );
}

/** "Booking 1/3" header with a segmented progress bar, as in the booking flow. */
export function StepHeader({
  step,
  total,
  title,
  subtitle,
  onClose,
}: {
  step: number;
  total: number;
  title: string;
  subtitle: string;
  onClose?: () => void;
}) {
  return (
    <div className="bg-panel px-5 pt-4 pb-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-bold text-gray-12">
            {title} {step}/{total}
          </p>
          <p className="text-sm text-gray-11">{subtitle}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-3 text-gray-12 hover:bg-gray-4"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              i < step ? "bg-brand-9" : "bg-gray-5",
            )}
          />
        ))}
      </div>
    </div>
  );
}

/** Rounded white card used for each block of a step. */
export function Panel({
  title,
  children,
  className,
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl bg-panel p-4 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_4px_16px_-4px_rgb(15_23_42/0.08)] ring-1 ring-gray-5 sm:p-5",
        className,
      )}
    >
      {title && <h2 className="mb-3 text-sm font-bold text-gray-12">{title}</h2>}
      {children}
    </section>
  );
}
