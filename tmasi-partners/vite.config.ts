import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// The app lives at tmasi.net/qr/. Locally the PHP API runs on 127.0.0.1:3019 (npm run api).
const API = "http://127.0.0.1:3019";

export default defineConfig({
  base: "/qr/",
  plugins: [react(), tailwind()],
  server: {
    proxy: {
      "/qr/api.php": API,
      "/p/": API,
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // GoDaddy runs any file with ".pl." in its name as Perl: keep hashed names free of dots.
    rollupOptions: { output: { entryFileNames: "assets/[name]-[hash].js", chunkFileNames: "assets/[name]-[hash].js", assetFileNames: "assets/[name]-[hash][extname]" } },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
