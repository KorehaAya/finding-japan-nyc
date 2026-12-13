import type { Metadata, Viewport } from "next";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/noto-serif-jp/700.css";
import "./theme.css";

export const metadata: Metadata = {
  title: "Finding Japan in NYC",
  description: "Explore Japanese cultural events, shops and cafés around New York City.",
  appleWebApp: { capable: true, title: "Finding Japan" },
};

export const viewport: Viewport = {
  themeColor: "#fcf8ee",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
