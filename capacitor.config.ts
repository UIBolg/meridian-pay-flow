import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.wared.app",
  appName: "Wared",
  webDir: "dist-app",
  backgroundColor: "#0f172b",
  plugins: {
    SystemBars: { style: "LIGHT", initialViewportFitValueHint: "cover" },
  },
};

export default config;
