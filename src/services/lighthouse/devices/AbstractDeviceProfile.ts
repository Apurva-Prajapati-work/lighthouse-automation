import type { IDeviceProfile } from "../../../core/interfaces/IDeviceProfile";
import type { DeviceName, LighthouseDeviceSettings } from "../../../types/device";

export abstract class AbstractDeviceProfile implements IDeviceProfile {
  constructor(
    private readonly name: DeviceName,
    private readonly settings: LighthouseDeviceSettings
  ) {}

  getName(): DeviceName {
    return this.name;
  }

  getSettings(): LighthouseDeviceSettings {
    return this.settings;
  }
}
