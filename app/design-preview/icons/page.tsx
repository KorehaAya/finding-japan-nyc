import type { Metadata } from "next";
import { IconLibrary } from "./IconLibrary";

export const metadata: Metadata = { title: "Icon library · Finding Japan in NYC" };

export default function IconsPage() {
  return <IconLibrary />;
}
