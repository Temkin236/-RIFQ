import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import { PREFS_SCRIPT } from "../src/lib/prefs/script";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// The demo runs the real RIFQ components as a static single-page app, so it can be
// hosted anywhere (including a sandboxed frame) with no server. Next-only modules are
// swapped for small shims; the companion runs its keyless retrieval in the browser.
const readerSearch: Plugin = {
  name: "rifq-demo-search",
  transform(code, id) {
    if (id.includes("quran-reader")) return code.replaceAll("window.location.search", "window.__rifqSearch()");
  },
};

const prefsScript: Plugin = {
  name: "rifq-demo-prefs",
  transformIndexHtml: (html) => html.replace("<!--prefs-->", `<script>${PREFS_SCRIPT}</script>`),
};

export default defineConfig({
  root: r("."),
  base: "./",
  plugins: [prefsScript, readerSearch, react(), tailwindcss()],
  define: {
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "undefined",
  },
  resolve: {
    alias: [
      { find: "next/link", replacement: r("./shims/link.tsx") },
      { find: "next/navigation", replacement: r("./shims/navigation.ts") },
      { find: "server-only", replacement: r("./shims/empty.ts") },
      { find: "@/lib/quran/load", replacement: r("./shims/load.ts") },
      { find: /^@\//, replacement: r("../src/") + "/" },
      { find: /^react$/, replacement: r("../node_modules/react") },
      { find: /^react-dom$/, replacement: r("../node_modules/react-dom") },
    ],
  },
  build: { outDir: r("./dist"), emptyOutDir: true, chunkSizeWarningLimit: 5000 },
});
