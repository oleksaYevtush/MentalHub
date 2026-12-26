import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "supabase", test: /node_modules[\\/]@supabase/ }, { name: "motion", test: /node_modules[\\/]framer-motion/ }],
        },
      },
    },
  },
  server: { port: 3000 },
});
