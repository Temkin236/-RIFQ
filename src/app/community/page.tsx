import type { Metadata } from "next";
import { CommunityBoard } from "@/components/community/community-board";

export const metadata: Metadata = { title: "Community", description: "Accessible Islamic learning events, announcements, volunteer opportunities and support initiatives." };

export default function CommunityPage() {
  return <CommunityBoard />;
}
