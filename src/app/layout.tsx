import type { Metadata, Viewport } from "next";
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kalsite.me";

export const viewport: Viewport = {
  themeColor: "#34d399",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "KAL'SITE",
  title: {
    default: "KAL'SITE — Arknights Games, Operators & Tools",
    template: "%s | KAL'SITE",
  },
  description:
    "Arknights web hub: Guess Who Am I, Zoom Out, Who's That Operator, Operator index, and tools like Holemore (Weedy single push Highmore).",
  keywords: [
    "Arknights",
    "Kal'site",
    "Arknights games",
    "Arknights Guess Who",
    "Arknights Zoom Out",
    "Who's That Operator",
    "Arknights IS3",
    "Weedy Highmore push calculator",
    "Holemore",
    "Arknights tools",
    "Arknights operators",
  ],
  icons: {
    icon: "/kaltsit-e1.png",
    apple: "/kaltsit-e1.png",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "KAL'SITE",
    title: "Arknights Games, Operators & Tools",
    description:
      "Guess Who Am I, Zoom Out, Who's That Operator, Operator index, and tools like Holemore (Weedy single push Highmore).",
  },
  twitter: {
    card: "summary_large_image",
    title: "KAL'SITE — Arknights Games, Operators & Tools",
    description:
      "Guess Who Am I, Zoom Out, Who's That Operator, Operator index, and tools like Holemore (Weedy single push Highmore).",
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "KAL'SITE",
              url: siteUrl,
              description:
                "Arknights web hub for mini-games, Operator archive, and IS3 tactical tools.",
            }),
          }}
        />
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
