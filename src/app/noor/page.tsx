import type { Metadata } from "next";
import { NoorView } from "@/components/ramadan/noor-view";

export const metadata: Metadata = {
  title: "Noor Streak",
  description: "Your private learning streak, calendar and collection of dates and sweets.",
};

export default function NoorPage() {
  return <NoorView />;
}
