import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import Script from "next/script";
import "./globals.css";

const themeBootstrap = `(() => {
  try {
    const saved = window.localStorage.getItem("digi-jockeys-theme");
    const mode = saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.themeMode = mode;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch {
    document.documentElement.dataset.themeMode = "system";
    document.documentElement.dataset.theme = "light";
    document.documentElement.style.colorScheme = "light";
  }
})();`;

export const metadata: Metadata = {
  title: {
    default: "DigiJockeys Office — AI Operations Center",
    template: "%s · DigiJockeys Office",
  },
  description: "Read-only mission control for verified AI agent and infrastructure operations.",
  applicationName: "DigiJockeys Office",
  metadataBase: new URL("https://digijockeys-office.vercel.app"),
  robots: { index: false, follow: false, noarchive: true },
  openGraph: {
    type: "website",
    siteName: "DigiJockeys Office",
    title: "DigiJockeys Office — AI Operations Center",
    description: "Read-only mission control for verified AI agent and infrastructure operations.",
    images: [{ url: "/brand/lockup.png", width: 420, height: 569, alt: "DigiJockeys" }],
  },
  twitter: {
    card: "summary",
    title: "DigiJockeys Office — AI Operations Center",
    description: "Read-only mission control for verified AI agent and infrastructure operations.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
      <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head><Script id="theme-bootstrap" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head>
      <body>{children}</body>
    </html>
  );
}
