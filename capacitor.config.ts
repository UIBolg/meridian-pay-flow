import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.wared.app",
  appName: "Wared",
  webDir: "dist-app",
  backgroundColor: "#f7f7f8",
  plugins: {
    SystemBars: { style: "LIGHT", initialViewportFitValueHint: "cover" },
  },
};

export default config;
