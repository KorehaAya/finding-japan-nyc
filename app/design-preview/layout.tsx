import type { Metadata } from "next";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/noto-serif-jp/700.css";
import "./tokens.css";
import "./preview.css";
import "./washi.css";

export const metadata: Metadata = {
  title: "Finding Japan in NYC · Design preview",
  icons: { icon: 'data:,' },
  robots: { index: false, follow: false },
};

// This route has its own root layout so preview typography stays isolated.
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
