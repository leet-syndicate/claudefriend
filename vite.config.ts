import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  // native/ holds C++ build output (thousands of files, often locked), src-tauri/ is Cargo's.
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/native/**", "**/src-tauri/**"] },
  },
});
