import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TopBar } from "@/components/TopBar";
import { ToastContainer } from "@/components/ToastContainer";
import { CREATOR_NAME, CREATOR_URL } from "@/lib/constants";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "KAL'SITE",
    template: "%s | KAL'SITE",
  },
  description:
    "Multipurpose Arknights web platform for games, records, and tools.",
  icons: {
    icon: "/kaltsit-e1.png",
  },
  openGraph: {
    type: "website",
    siteName: "KAL'SITE",
    title: "KAL'SITE",
    description:
      "Multipurpose Arknights web platform for games, records, and tools.",
  },
  twitter: {
    card: "summary_large_image",
    title: "KAL'SITE",
    description:
      "Multipurpose Arknights web platform for games, records, and tools.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-mono bg-[var(--background)] text-[var(--foreground)] overflow-x-hidden">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <TopBar />
          <main className="flex-1 flex flex-col">{children}</main>
          <footer className="border-t border-[var(--border)] py-2.5 px-4 text-[11px] text-[var(--muted-foreground)] text-center">
            Created with{" "}
            <span className="text-rose-400" aria-label="love">
              &lt;3
            </span>{" "}
            by{" "}
            <a
              href={CREATOR_URL}
              target={CREATOR_URL !== "#" ? "_blank" : undefined}
              rel={CREATOR_URL !== "#" ? "noopener noreferrer" : undefined}
              className="text-[var(--foreground)] hover:text-[var(--primary)] underline underline-offset-2 transition-colors"
            >
              {CREATOR_NAME}
            </a>
          </footer>
          <ToastContainer />
        </ThemeProvider>
      </body>
    </html>
  );
}
