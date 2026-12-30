import type { IDeviceProfile } from "../../../core/interfaces/IDeviceProfile";
import { DEVICE_NAMES, type DeviceName } from "../../../types/device";
import { DesktopProfile } from "./DesktopProfile";
import { MobileProfile } from "./MobileProfile";
import { TabletProfile } from "./TabletProfile";

export class DeviceProfileFactory {
  create(name: DeviceName): IDeviceProfile {
    switch (name) {
      case "mobile":
        return new MobileProfile();
      case "desktop":
        return new DesktopProfile();
      case "tablet":
        return new TabletProfile();
      default: {
        const exhaustive: never = name;
        throw new Error(`Unsupported device: ${String(exhaustive)}`);
      }
    }
  }

  resolve(names: DeviceName[]): IDeviceProfile[] {
    return names.map((name) => this.create(name));
  }

  parse(
    input: string | string[] | undefined,
    fallback: DeviceName[]
  ): DeviceName[] {
    if (input === undefined) {
      return [...fallback];
    }

    const rawValues = Array.isArray(input) ? input : input.split(",");
    const parsed: DeviceName[] = [];

    for (const rawValue of rawValues) {
      const normalized = rawValue.trim().toLowerCase();

      if (!normalized) {
        continue;
      }

      if (!this.isDeviceName(normalized)) {
        throw new Error(
          `Invalid device "${rawValue.trim()}". Must be one of: ${DEVICE_NAMES.join(", ")}.`
        );
      }

      if (!parsed.includes(normalized)) {
        parsed.push(normalized);
      }
    }

    if (parsed.length === 0) {
      throw new Error(
        `At least one device is required. Must be one of: ${DEVICE_NAMES.join(", ")}.`
      );
    }

    return parsed;
  }

  private isDeviceName(value: string): value is DeviceName {
    return (DEVICE_NAMES as readonly string[]).includes(value);
  }
}
