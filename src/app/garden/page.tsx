import type { Metadata } from "next";
import { GardenView } from "@/components/garden/garden-view";

export const metadata: Metadata = { title: "RIFQ Garden" };

export default function GardenPage() {
  return <GardenView />;
}
