import type { Metadata } from "next";
import { PrivateBook } from "./private-book";

export const metadata: Metadata = {
  title: "Goshuin book · Finding Japan in NYC",
  robots: { index: false, follow: false },
};

export default function BookPage() {
  return <PrivateBook />;
}
