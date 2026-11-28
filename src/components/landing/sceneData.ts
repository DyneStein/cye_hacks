/** Data shared by the landing page and its 3D restaurant (kept free of three.js). */

export type TableState = "free" | "seated" | "bill" | "reserved" | "clean";

/** Shared, mutable scroll and pointer state, written by the page, read every frame. */
export type SceneInput = { progress: number; px: number; py: number };

export const STATE_LOOK: Record<TableState, { color: string; label: string; solid?: boolean }> = {
  free: { color: "#22a06b", label: "Free" },
  seated: { color: "#ea6a12", label: "Seated" },
  bill: { color: "#ea6a12", label: "Bill", solid: true },
  reserved: { color: "#4f6fe0", label: "Reserved" },
  clean: { color: "#8a94a6", label: "Cleaning" },
};

export type TableDef = {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  round?: boolean;
  seats: number;
  /** States this table moves through, one step per tick. */
  cycle: TableState[];
  /** Extra line on the label per state. */
  lines?: Partial<Record<TableState, string>>;
  pendant?: boolean;
};

export const TABLES: TableDef[] = [
  {
    id: "F-01",
    x: -4.3,
    z: -2.5,
    w: 2.1,
    d: 1.1,
    seats: 6,
    cycle: ["bill", "clean", "free", "seated", "seated", "seated"],
    lines: { bill: "free ~9:10", seated: "6 guests" },
    pendant: true,
  },
  {
    id: "F-02",
    x: -0.9,
    z: -2.5,
    w: 2.1,
    d: 1.1,
    seats: 6,
    cycle: ["reserved", "reserved", "reserved", "seated", "seated", "seated"],
    lines: { reserved: "Ayesha ×5 · 8:30", seated: "arrived" },
    pendant: true,
  },
  {
    id: "F-03",
    x: -4.1,
    z: 0.7,
    w: 2.6,
    d: 1.2,
    seats: 8,
    cycle: ["seated"],
    lines: { seated: "42m · free ~9:40" },
    pendant: true,
  },
  {
    id: "T-04",
    x: -0.6,
    z: 0.7,
    w: 1.1,
    d: 1.1,
    seats: 4,
    cycle: ["free", "free", "seated", "seated", "seated", "seated"],
    lines: { seated: "walk-in ×2" },
  },
  {
    id: "T-05",
    x: 1.3,
    z: 0.7,
    w: 1.1,
    d: 1.1,
    seats: 4,
    cycle: ["seated", "seated", "seated", "bill", "bill", "seated"],
    lines: { seated: "ordered by QR", bill: "bill asked by QR" },
  },
  {
    id: "R-01",
    x: 4.4,
    z: 0.9,
    w: 1.4,
    d: 1.4,
    round: true,
    seats: 4,
    cycle: ["free", "reserved", "reserved", "reserved", "free", "free"],
    lines: { reserved: "next 9:00" },
    pendant: true,
  },
  {
    id: "F-06",
    x: -1.3,
    z: 3.4,
    w: 3.2,
    d: 1.1,
    seats: 8,
    cycle: ["free", "free", "free", "free", "seated", "seated"],
    lines: { free: "10 seats", seated: "family ×8" },
    pendant: true,
  },
  {
    id: "T-07",
    x: 3.5,
    z: 3.4,
    w: 1.1,
    d: 1.1,
    round: true,
    seats: 2,
    cycle: ["seated", "seated", "seated", "bill", "clean", "free"],
    lines: { seated: "2 guests" },
  },
];
