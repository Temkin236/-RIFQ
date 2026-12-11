"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { IconMic, IconStop } from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import { parseVoiceCommand, type VoiceCommand } from "@/lib/speech/commands";
import { getRecognition, type Recognition } from "@/lib/speech/recognition";

/**
 * Voice Mode controller. Only rendered when voice commands are enabled. Uses the browser's
 * speech recognition; commands are understood in English and Arabic.
 */
const noopSubscribe = () => () => {};

export function VoiceControl({ onCommand }: { onCommand: (c: VoiceCommand) => void }) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => !!getRecognition(),
    () => null,
  );
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const recRef = useRef<Recognition | null>(null);
  const wantRef = useRef(false);
  const cmdRef = useRef(onCommand);
  useEffect(() => {
    cmdRef.current = onCommand;
  });

  useEffect(() => () => {
    wantRef.current = false;
    recRef.current?.abort();
  }, []);

  if (!prefs.voiceCommands) return null;

  const start = () => {
    const Ctor = getRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang === "ar" ? "ar-SA" : "en-US";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r.isFinal) continue;
        const text = r[0].transcript.trim();
        setHeard(text);
        const cmd = parseVoiceCommand(text);
        if (cmd) cmdRef.current(cmd);
        else announce(t.reader.voiceUnknown, { force: true });
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantRef.current = false;
        setListening(false);
        announce(t.reader.voiceUnsupported, { force: true });
      }
    };
    rec.onend = () => {
      // Browsers stop recognition after silence; keep listening until the user stops it.
      if (wantRef.current) {
        try {
          rec.start();
        } catch {
          setListening(false);
        }
      } else setListening(false);
    };
    recRef.current = rec;
    wantRef.current = true;
    rec.start();
    setListening(true);
    announce(t.reader.voiceListening, { force: true });
  };

  const stop = () => {
    wantRef.current = false;
    recRef.current?.stop();
    setListening(false);
  };

  if (supported === false) {
    return <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">{t.reader.voiceUnsupported}</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant={listening ? "danger" : "primary"} onClick={listening ? stop : start} aria-pressed={listening}>
        {listening ? <IconStop size={18} /> : <IconMic size={18} />}
        {listening ? t.reader.voiceStop : t.reader.voiceStart}
      </Button>
      <p className="text-sm text-muted" aria-live="polite">
        {listening ? (heard ? fmt(t.reader.voiceHeard, { text: heard }) : t.reader.voiceHelp) : t.reader.voiceHelp}
      </p>
    </div>
  );
}
