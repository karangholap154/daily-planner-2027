import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-bricolage",
});

const body = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Daymark",
  title: {
    default: "Daymark",
    template: "%s · Daymark",
  },
  description:
    "Private personal Life OS for planning days, tasks, habits, goals, finances, career, learning, health, and reflection.",
  openGraph: {
    type: "website",
    siteName: "Daymark",
    title: "Daymark — Personal Life OS",
    description:
      "Private personal Life OS for planning days, tasks, habits, goals, finances, career, learning, health, and reflection.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Daymark — Personal Life OS",
    description:
      "Private personal Life OS for planning days, tasks, habits, goals, finances, career, learning, health, and reflection.",
  },
  appleWebApp: {
    capable: true,
    title: "Daymark",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf1f5" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background font-sans text-foreground tabular-nums">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
