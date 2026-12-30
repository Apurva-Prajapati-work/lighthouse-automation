export const DEVICE_NAMES = ["mobile", "desktop", "tablet"] as const;

export type DeviceName = (typeof DEVICE_NAMES)[number];

export interface ScreenEmulationSettings {
  mobile: boolean;
  width: number;
  height: number;
  deviceScaleFactor: number;
  disabled: boolean;
}

export interface ThrottlingSettings {
  rttMs: number;
  throughputKbps: number;
  requestLatencyMs: number;
  downloadThroughputKbps: number;
  uploadThroughputKbps: number;
  cpuSlowdownMultiplier: number;
}

export interface LighthouseDeviceSettings {
  formFactor: "mobile" | "desktop";
  screenEmulation: ScreenEmulationSettings;
  throttling: ThrottlingSettings;
  emulatedUserAgent: string;
}
