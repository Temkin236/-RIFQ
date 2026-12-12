import { IconBook, IconBrain, IconEye, IconMic, IconSpeaker } from "@/components/ui/icons";
import type { AdaptiveMode } from "@/lib/prefs/types";

export function ModeIcon({ mode, size = 22 }: { mode: AdaptiveMode; size?: number }) {
  switch (mode) {
    case "read":
      return <IconBook size={size} />;
    case "listen":
      return <IconSpeaker size={size} />;
    case "visual":
      return <IconEye size={size} />;
    case "simple":
      return <IconBrain size={size} />;
    case "voice":
      return <IconMic size={size} />;
  }
}
