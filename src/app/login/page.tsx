import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getStaffSession } from "@/lib/auth";
import { Wordmark } from "@/components/Brand";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · dish.ly" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getStaffSession()) redirect("/floor");
  const demo = process.env.SHOW_DEMO_LOGIN !== "0";
  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      <section className="relative isolate hidden overflow-hidden bg-brand-9 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(rgb(255 255 255) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-40 -left-20 -z-10 h-96 w-[36rem] rounded-full bg-brand-7 opacity-40 blur-[110px]"
        />
        <Link href="/" aria-label="Home">
          <Wordmark className="text-xl text-white" onDark />
        </Link>
        <div className="max-w-md">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance">
            The door, the floor and the table on one screen.
          </h2>
          <ul className="mt-8 space-y-4 text-sm text-white/75">
            {[
              "The live room with every table's state and the night's bookings",
              "A waiting list guests join and follow from their own phone",
              "Turn-time estimates learned from your own service",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-tangerine-7"
                  aria-hidden="true"
                />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/50">Capital Youth Expo 2026 · Innovation Sprint</p>
      </section>

      <section className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-sm">
          <Link href="/" aria-label="Home" className="lg:hidden">
            <Wordmark className="text-xl text-gray-12" />
          </Link>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight text-gray-12 lg:mt-0">
            Staff sign in
          </h1>
          <p className="mt-1.5 mb-7 text-sm text-gray-11">
            The host screen, bookings and guest book.
          </p>
          <LoginForm demo={demo} />
        </div>
      </section>
    </main>
  );
}
