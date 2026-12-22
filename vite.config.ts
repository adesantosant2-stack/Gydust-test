import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" so the built files work inside the Android WebView (file://) and on a web host.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { target: "es2020", outDir: "dist" },
  server: { port: 3000, host: "0.0.0.0" },
});
