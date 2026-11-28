import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Wordmark } from "@/components/Brand";
import HeroStage from "@/components/landing/HeroStage";
import { PhoneTrio, TiltIn } from "@/components/landing/ScrollMotion";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The promises, one line each. Every one of them is a screen you can open in the demo. */
const PROMISES = [
  {
    title: "Nobody queues just to order.",
    body: "A QR on every table. Guests order and ask for the bill from their phone.",
  },
  {
    title: "Less running for your waiters.",
    body: "Orders, bill requests and waiter calls arrive on one board, not by waving.",
  },
  {
    title: "Never two parties for one table.",
    body: "The database itself refuses a clash. Two guests click at once: one wins.",
  },
  {
    title: "A no-show is a table back on sale.",
    body: "A reminder before, a grace period after, then the waiting list gets the table.",
  },
  {
    title: "The wait you quote is the wait they get.",
    body: "Turn times are learned from your own meals, with a range, not a guess.",
  },
  {
    title: "Nothing for guests to download.",
    body: "Booking, waiting list and ordering all run in the phone's browser.",
  },
];

export default async function Home() {
  const demo = await prisma.restaurant
    .findFirst({ orderBy: { createdAt: "asc" }, select: { slug: true, name: true } })
    .catch(() => null);

  return (
    <div className="flex flex-1 flex-col bg-panel">
      <main className="flex-1">
        <HeroStage demoSlug={demo?.slug ?? null} />

        {/* The real product, standing up as you arrive. */}
        <section className="relative overflow-hidden bg-[#0b1430] pb-24 text-white">
          <div className="mx-auto max-w-6xl px-5 pt-10 text-center">
            <p className="text-sm font-semibold text-tangerine-7">The host stand</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              The whole room, live, at the door.
            </h2>
          </div>
          <div className="mx-auto mt-14 max-w-6xl px-5">
            <TiltIn>
              <div className="overflow-hidden rounded-xl bg-white shadow-[0_50px_120px_-30px_rgb(0_0_0/0.7)] ring-1 ring-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/screens/host-floor.jpg"
                  alt="The host stand: the night's bookings on the left, the live floor plan with every table's state on the right."
                  width={2000}
                  height={1250}
                  className="block h-auto w-full"
                />
              </div>
            </TiltIn>
          </div>
        </section>

        {/* The promises, plainly. */}
        <section className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-gray-12 sm:text-5xl">
            Six things your restaurant stops worrying about.
          </h2>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-gray-5 ring-1 ring-gray-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map((p, i) => (
              <div key={p.title} className="bg-panel p-7 sm:p-8">
                <p className="font-mono text-xs text-tangerine-10">0{i + 1}</p>
                <h3 className="mt-5 text-xl leading-snug font-semibold tracking-tight text-gray-12 sm:text-2xl">
                  {p.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-gray-11">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* The guest's side. */}
        <section className="overflow-hidden border-t border-gray-4 bg-background py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight text-balance text-gray-12 sm:text-5xl">
                Guests need nothing but their phone.
              </h2>
              <p className="mt-4 text-gray-11">
                No app, no account. A WhatsApp number is the whole sign-up.
              </p>
            </div>
            <div className="mt-16">
              <PhoneTrio
                phones={[
                  {
                    src: "/screens/phone-booking.jpg",
                    label: "Book a table",
                    alt: "Booking a table on a phone",
                  },
                  {
                    src: "/screens/phone-table-order.jpg",
                    label: "Order at the table",
                    alt: "Ordering from the table QR on a phone",
                  },
                  {
                    src: "/screens/phone-waitlist.jpg",
                    label: "Wait in the car",
                    alt: "Joining the waiting list on a phone",
                  },
                ]}
              />
            </div>
          </div>
        </section>

        {/* Call to action. */}
        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="relative isolate overflow-hidden rounded-3xl bg-[#0b1430] px-6 py-16 text-center text-white sm:px-12">
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 -z-10 h-72 w-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-7 opacity-40 blur-[110px]"
            />
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              Run tonight&apos;s service at {demo?.name ?? "the demo restaurant"}.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-white/70">
              Fourteen tables and a busy evening already in progress. One tap to sign in.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="flex min-h-12 items-center gap-2 rounded-full bg-tangerine-9 px-6 font-semibold text-white shadow-lg shadow-tangerine-9/30 hover:bg-tangerine-10"
              >
                Open the live demo <ArrowRight className="size-4" />
              </Link>
              {demo && (
                <Link
                  href={`/r/${demo.slug}/reserve`}
                  className="flex min-h-12 items-center rounded-full px-6 font-semibold text-white ring-1 ring-white/25 hover:bg-white/10"
                >
                  Book as a guest
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-gray-10 sm:flex-row">
          <Wordmark className="text-sm text-gray-12" />
          <p>Built for Capital Youth Expo 2026 · Innovation Sprint, Open Innovation track</p>
        </div>
      </footer>
    </div>
  );
}
