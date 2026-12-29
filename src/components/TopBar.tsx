"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, Shield, X } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./Button";

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, initialized, fetchUser, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!initialized) {
      void fetchUser();
    }
  }, [initialized, fetchUser]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setMobileMenuOpen(false);
    await logout();
    router.push("/");
  }

  const gamesActive =
    pathname === "/games" ||
    pathname.startsWith("/games/") ||
    pathname.startsWith("/guess-who-am-i") ||
    pathname.startsWith("/zoom-out") ||
    pathname.startsWith("/whos-that-operator");
  const operatorsActive =
    pathname === "/operators" || pathname.startsWith("/operators/");
  const toolsActive =
    pathname === "/tools" || pathname.startsWith("/tools/");
  const adminActive =
    pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdmin =
    user?.roleId === "administrator" ||
    user?.roleId === "super-administrator";

  const navLinkClass = (active: boolean) =>
    `px-3 py-1.5 text-xs tracking-wider border transition-colors shrink-0 ${active
      ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
      : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
    }`;

  const mobileNavLinkClass = (active: boolean) =>
    `w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold tracking-wider border transition-colors ${active
      ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
      : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--card)]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur">
      <div className="max-w-6xl mx-auto h-14 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 text-[var(--foreground)] hover:text-[var(--primary)] transition-colors shrink-0"
          >
            <span className="h-7 w-7 sm:h-8 sm:w-8 border border-[var(--primary)]/60 bg-[var(--card)] overflow-hidden shrink-0">
              <img
                src="/kaltsit-e1.png"
                alt="Kal'site"
                className="h-full w-full object-cover"
              />
            </span>
            <span className="font-bold tracking-[0.1em] sm:tracking-[0.12em] text-xs sm:text-sm">
              KAL&apos;SITE
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            <Link href="/games" className={navLinkClass(gamesActive)}>
              GAMES
            </Link>

            <Link href="/operators" className={navLinkClass(operatorsActive)}>
              OPERATORS
            </Link>

            <Link href="/tools" className={navLinkClass(toolsActive)}>
              TOOLS
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-1.5 ${navLinkClass(adminActive)}`}
              >
                <Shield className="h-3.5 w-3.5" />
                ADMIN
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggle />

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <span className="px-2.5 py-1.5 border border-[var(--border)] bg-[var(--card)] text-xs max-w-[150px] truncate">
                  {user.globalName || user.username}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>SIGN OUT</span>
                </Button>
              </>
            ) : (
              <Link href="/login">
                <Button size="sm">SIGN IN</Button>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="md:hidden h-8 w-8 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--background)] px-3 py-3 space-y-2 shadow-xl">
          <nav className="flex flex-col gap-1">
            <Link href="/games" className={mobileNavLinkClass(gamesActive)}>
              GAMES
            </Link>

            <Link
              href="/operators"
              className={mobileNavLinkClass(operatorsActive)}
            >
              OPERATORS
            </Link>

            <Link href="/tools" className={mobileNavLinkClass(toolsActive)}>
              TOOLS
            </Link>

            {isAdmin && (
              <Link href="/admin" className={mobileNavLinkClass(adminActive)}>
                <Shield className="h-3.5 w-3.5" />
                ADMIN
              </Link>
            )}
          </nav>

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
            {user ? (
              <>
                <span className="text-xs text-[var(--muted-foreground)] truncate">
                  Signed in as{" "}
                  <strong className="text-[var(--foreground)]">
                    {user.globalName || user.username}
                  </strong>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  SIGN OUT
                </Button>
              </>
            ) : (
              <Link href="/login" className="w-full">
                <Button size="sm" className="w-full">
                  SIGN IN
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
