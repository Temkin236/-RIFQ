import type { Metadata } from "next";
import { Profile } from "@/components/account/profile";

export const metadata: Metadata = { title: "Profile and data" };

export default function ProfilePage() {
  return <Profile />;
}
