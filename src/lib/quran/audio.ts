import type { Reciter } from "@/lib/prefs/types";

/**
 * Per-ayah recitation from the Islamic Network CDN (the audio CDN behind alquran.cloud).
 * Format: https://cdn.islamic.network/quran/audio/{bitrate}/{edition}/{globalAyah}.mp3
 */
const BITRATE: Record<Reciter, number> = { "ar.alafasy": 128, "ar.husary": 128 };

export function ayahAudioUrl(reciter: Reciter, globalAyah: number): string {
  return `https://cdn.islamic.network/quran/audio/${BITRATE[reciter]}/${reciter}/${globalAyah}.mp3`;
}
