import type { DeviceName, LighthouseDeviceSettings } from "../../types/device";

export interface IDeviceProfile {
  getName(): DeviceName;
  getSettings(): LighthouseDeviceSettings;
}
