import { defineConfig } from "vite";

// The standalone HTML needs one inlined script, the web app loads features on demand.
export default defineConfig(({ mode }) =>
  mode === "offline"
    ? {
        build: {
          outDir: ".offline-build",
          copyPublicDir: false,
          rollupOptions: { output: { inlineDynamicImports: true } },
        },
      }
    : {},
);
