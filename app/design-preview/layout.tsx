import type { Metadata } from "next";
import "./preview.css";
import "./washi.css";

export const metadata: Metadata = {
  title: "Finding Japan in NYC · Design preview",
  icons: { icon: 'data:,' },
  robots: { index: false, follow: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
