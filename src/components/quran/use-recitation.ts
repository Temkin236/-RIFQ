"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ayahAudioUrl } from "@/lib/quran/audio";
import type { Ayah } from "@/lib/quran/types";
import type { Reciter } from "@/lib/prefs/types";

interface Options {
  ayahs: Ayah[];
  index: number;
  setIndex: (i: number) => void;
  reciter: Reciter;
  rate: number;
  repeatCount: number;
  autoAdvance: boolean;
  onEvent?: (
    e: { type: "playing"; index: number } | { type: "paused" } | { type: "ended" } | { type: "error" } | { type: "verseEnded"; index: number },
  ) => void;
  mediaTitle: string;
}

/**
 * Verse-by-verse recitation. One <audio> element plays the current ayah; the next ayah is
 * preloaded so continuous recitation has no gap. Repeats, auto-advance and speed are applied
 * here so every adaptive mode shares the same behaviour.
 */
export function useRecitation(o: Options) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const playsLeft = useRef(o.repeatCount);
  const latest = useRef(o);
  useLayoutEffect(() => {
    latest.current = o;
  });

  const load = useCallback((i: number) => {
    const audio = audioRef.current;
    const { ayahs, reciter, rate } = latest.current;
    if (!audio || !ayahs[i]) return null;
    const src = ayahAudioUrl(reciter, ayahs[i].g);
    if (audio.src !== src) audio.src = src;
    audio.playbackRate = rate;
    // Preload the following verse.
    const nextAyah = ayahs[i + 1];
    if (nextAyah) {
      preloadRef.current ??= new Audio();
      preloadRef.current.preload = "auto";
      preloadRef.current.src = ayahAudioUrl(reciter, nextAyah.g);
    }
    return audio;
  }, []);

  const play = useCallback(
    (i?: number) => {
      const idx = i ?? latest.current.index;
      if (idx !== latest.current.index) latest.current.setIndex(idx);
      playsLeft.current = latest.current.repeatCount;
      const audio = load(idx);
      if (!audio) return;
      if (i !== undefined) audio.currentTime = 0;
      setError(false);
      setLoading(true);
      audio.play().catch((err: unknown) => {
        // AbortError happens when a new src interrupts a pending play(); not a real failure.
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoading(false);
        setPlaying(false);
        setError(true);
        latest.current.onEvent?.({ type: "error" });
      });
    },
    [load],
  );

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  /** Jump within the current verse (seconds). Only real playback time; no word timing is implied. */
  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(Math.max(seconds, 0), audio.duration);
    setTime(audio.currentTime);
  }, []);

  const toggle = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) pause();
    else play();
  }, [pause, play]);

  // Wire audio element events once the element is attached.
  useEffect(() => {
    const audio = audioEl;
    audioRef.current = audio;
    if (!audio) return;
    const onPlaying = () => {
      setLoading(false);
      setPlaying(true);
      latest.current.onEvent?.({ type: "playing", index: latest.current.index });
    };
    const onPause = () => {
      setPlaying(false);
      if (!audio.ended) latest.current.onEvent?.({ type: "paused" });
    };
    const onWaiting = () => setLoading(true);
    const onTime = () => setTime(audio.currentTime);
    const onDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEmptied = () => {
      setTime(0);
      setDuration(0);
    };
    const onError = () => {
      if (!audio.getAttribute("src")) return;
      setLoading(false);
      setPlaying(false);
      setError(true);
      latest.current.onEvent?.({ type: "error" });
    };
    const onEnded = () => {
      const { index, ayahs, autoAdvance, setIndex } = latest.current;
      latest.current.onEvent?.({ type: "verseEnded", index });
      playsLeft.current -= 1;
      if (playsLeft.current > 0) {
        audio.currentTime = 0;
        void audio.play();
        return;
      }
      if (autoAdvance && index < ayahs.length - 1) {
        const next = index + 1;
        setIndex(next);
        playsLeft.current = latest.current.repeatCount;
        load(next);
        void audio.play().catch(() => setError(true));
      } else {
        setPlaying(false);
        latest.current.onEvent?.({ type: "ended" });
      }
    };
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("durationchange", onDuration);
    audio.addEventListener("loadedmetadata", onDuration);
    audio.addEventListener("emptied", onEmptied);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("durationchange", onDuration);
      audio.removeEventListener("loadedmetadata", onDuration);
      audio.removeEventListener("emptied", onEmptied);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
    };
  }, [audioEl, load]);

  // Live speed changes.
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = o.rate;
  }, [o.rate]);

  // Reciter change while playing: restart the current verse with the new voice.
  const reciterRef = useRef(o.reciter);
  useEffect(() => {
    if (reciterRef.current === o.reciter) return;
    reciterRef.current = o.reciter;
    if (audioRef.current && !audioRef.current.paused) play(latest.current.index);
  }, [o.reciter, play]);

  // Media Session: lock-screen, headset and hardware media keys.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title: o.mediaTitle, artist: o.reciter, album: "RIFQ" });
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => play()],
      ["pause", () => pause()],
      ["nexttrack", () => play(Math.min(latest.current.index + 1, latest.current.ayahs.length - 1))],
      ["previoustrack", () => play(Math.max(latest.current.index - 1, 0))],
      ["seekto", (d) => d.seekTime !== undefined && seek(d.seekTime)],
    ];
    for (const [a, h] of handlers) {
      try {
        ms.setActionHandler(a, h);
      } catch {
        /* unsupported action */
      }
    }
    return () => {
      for (const [a] of handlers) {
        try {
          ms.setActionHandler(a, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [o.mediaTitle, o.reciter, play, pause, seek]);

  return { attach: setAudioEl, playing, loading, error, play, pause, toggle, seek, time, duration };
}
