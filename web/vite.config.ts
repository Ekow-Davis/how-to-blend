import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) }
  },
  server: {
    // Dev proxy so the client can call /api without CORS or an env var. In
    // production VITE_API_BASE points at the Railway service instead.
    proxy: {
      "/api": { target: "http://localhost:8787", changeOrigin: true }
    }
  },
  build: {
    // SPEC §5: three.js must never land in the main bundle. It is imported only
    // from demos/three-scenes.ts, which is itself dynamically imported.
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Both three-importing modules (demos + the landing hero) share one
          // lazy chunk, so a regression that pulls three into the main bundle
          // is visible in the build output rather than hidden inside it.
          if (id.includes("node_modules/three")) return "three";
        }
      }
    },
    chunkSizeWarningLimit: 700
  }
});
