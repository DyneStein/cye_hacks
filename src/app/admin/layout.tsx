import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, LogOut, UtensilsCrossed } from "lucide-react";
import { getStaffSession, ADMIN_ROLES } from "@/lib/auth";
import { Wordmark } from "@/components/Brand";

export const dynamic = "force-dynamic";

/** Owner and manager screens. Hosts go straight to the host screen. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!ADMIN_ROLES.includes(session.user.role)) redirect("/floor");
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-gray-5 bg-panel/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" aria-label="Home">
            <Wordmark className="text-lg text-gray-12" />
          </Link>
          <span className="hidden h-5 w-px bg-gray-5 sm:block" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm text-gray-11">
            {session.restaurant.name}
            <span className="hidden sm:inline"> · {session.user.name}</span>
          </span>
          <Link
            href="/floor"
            className="flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-11 hover:bg-gray-3 hover:text-gray-12"
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">Host stand</span>
          </Link>
          <Link
            href="/orders"
            className="flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-11 hover:bg-gray-3 hover:text-gray-12"
          >
            <UtensilsCrossed className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">Orders</span>
          </Link>
          <form action="/api/auth/logout" method="post">
            <button
              className="flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-11 hover:bg-gray-3 hover:text-gray-12"
              aria-label="Sign out"
            >
              <LogOut className="size-4" /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
