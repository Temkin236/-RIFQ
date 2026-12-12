"use client";

import type { ReactNode } from "react";
import { IconBrain, IconEar, IconEye, IconHand } from "@/components/ui/icons";
import { Segmented, Slider, Switch } from "@/components/ui/controls";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import type { Prefs } from "@/lib/prefs/types";

type ToggleKey =
  | "announce"
  | "readAloudAnswers"
  | "captions"
  | "visualAlerts"
  | "transliteration"
  | "largeTargets"
  | "shortcuts"
  | "voiceCommands"
  | "autoAdvance"
  | "simplified"
  | "effects3d"
  | "focusView"
  | "plainLanguage";

function Group({ icon, title, desc, children }: { icon: ReactNode; title: string; desc: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl glass p-6 shadow-soft">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">{icon}</span>
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-sm text-muted">{desc}</p>
        </div>
      </div>
      <div className="mt-3 divide-y divide-line">{children}</div>
    </section>
  );
}

export function SettingsPanels() {
  const { t } = useI18n();
  const prefs = usePrefs();
  const s = t.a11y.settings;

  const toggle = (key: ToggleKey) => (
    <Switch
      key={key}
      label={s[key].label}
      description={s[key].desc}
      checked={prefs[key]}
      onChange={(v) => setPrefs({ [key]: v } as Partial<Prefs>)}
    />
  );

  return (
    <div className="grid gap-6">
      <Group icon={<IconEye />} title={t.a11y.vision.title} desc={t.a11y.vision.desc}>
        <Slider label={s.textScale.label} description={s.textScale.desc} value={prefs.textScale} min={0.9} max={1.6} step={0.05} onChange={(v) => setPrefs({ textScale: v })} />
        <Slider label={s.arabicScale.label} description={s.arabicScale.desc} value={prefs.arabicScale} min={0.8} max={2} step={0.1} onChange={(v) => setPrefs({ arabicScale: v })} />
        <Switch label={s.contrast.label} description={s.contrast.desc} checked={prefs.contrast === "high"} onChange={(v) => setPrefs({ contrast: v ? "high" : "normal" })} />
        <Segmented
          label={s.theme.label}
          description={s.theme.desc}
          value={prefs.theme}
          onChange={(v) => setPrefs({ theme: v })}
          options={[
            { value: "system", label: t.header.themeSystem },
            { value: "light", label: t.header.themeLight },
            { value: "dark", label: t.header.themeDark },
          ]}
        />
        {toggle("announce")}
        {toggle("readAloudAnswers")}
      </Group>

      <Group icon={<IconEar />} title={t.a11y.hearing.title} desc={t.a11y.hearing.desc}>
        {toggle("captions")}
        {toggle("visualAlerts")}
        {toggle("transliteration")}
      </Group>

      <Group icon={<IconHand />} title={t.a11y.motor.title} desc={t.a11y.motor.desc}>
        {toggle("largeTargets")}
        {toggle("shortcuts")}
        {toggle("voiceCommands")}
        {toggle("autoAdvance")}
      </Group>

      <Group icon={<IconBrain />} title={t.a11y.cognitive.title} desc={t.a11y.cognitive.desc}>
        {toggle("simplified")}
        {toggle("focusView")}
        {toggle("plainLanguage")}
        {toggle("effects3d")}
        <Segmented
          label={s.spacing.label}
          description={s.spacing.desc}
          value={prefs.spacing}
          onChange={(v) => setPrefs({ spacing: v })}
          options={[
            { value: "normal", label: s.spacingNormal },
            { value: "relaxed", label: s.spacingRelaxed },
            { value: "loose", label: s.spacingLoose },
          ]}
        />
        <Segmented
          label={s.motion.label}
          description={s.motion.desc}
          value={prefs.motion}
          onChange={(v) => setPrefs({ motion: v })}
          options={[
            { value: "system", label: s.motionSystem },
            { value: "reduce", label: s.motionReduce },
            { value: "full", label: s.motionFull },
          ]}
        />
      </Group>
    </div>
  );
}
