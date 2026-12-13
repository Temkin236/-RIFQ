"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { IconCheck, IconDownload } from "@/components/ui/icons";
import { useI18n } from "@/lib/i18n/use-i18n";
import { promptInstall, useInstall } from "@/lib/pwa/install";

/**
 * "Install RIFQ" card. Uses the browser's own install dialog where there is one,
 * and plain instructions where there isn't (Safari on iPhone and iPad, Firefox).
 */
export function InstallCard({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const I = t.ramadanAbout.install;
  const state = useInstall();
  const [message, setMessage] = useState("");
  if (state === "unknown") return null;
  return (
    <section aria-labelledby="install-title" className={`glass rounded-3xl p-6 ${className}`} data-testid="install-card" data-state={state}>
      <h2 id="install-title" className="flex items-center gap-2 text-xl font-semibold">
        <IconDownload size={22} aria-hidden="true" />
        {I.title}
      </h2>
      {state === "installed" ? (
        <p className="mt-3 flex items-center gap-2 font-semibold text-brand">
          <IconCheck size={20} aria-hidden="true" />
          {I.installed}
        </p>
      ) : (
        <>
          <p className="mt-2 text-muted">{I.body}</p>
          {state === "available" && (
            <Button
              className="mt-4"
              data-testid="install-button"
              onClick={async () => {
                if (await promptInstall()) setMessage(I.done);
              }}
            >
              <IconDownload size={20} aria-hidden="true" />
              {I.button}
            </Button>
          )}
          {state === "ios" && <p className="mt-3 font-semibold">{I.ios}</p>}
          {state === "manual" && <p className="mt-3 font-semibold">{I.other}</p>}
        </>
      )}
      <p role="status" className="mt-2 font-semibold text-brand">
        {message}
      </p>
    </section>
  );
}
