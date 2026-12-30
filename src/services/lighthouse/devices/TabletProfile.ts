import { AbstractDeviceProfile } from "./AbstractDeviceProfile";

export class TabletProfile extends AbstractDeviceProfile {
  constructor() {
    super("tablet", {
      formFactor: "mobile",
      screenEmulation: {
        mobile: true,
        width: 768,
        height: 1024,
        deviceScaleFactor: 2,
        disabled: false,
      },
      throttling: {
        rttMs: 150,
        throughputKbps: 1638.4,
        requestLatencyMs: 562.5,
        downloadThroughputKbps: 1474.56,
        uploadThroughputKbps: 675,
        cpuSlowdownMultiplier: 4,
      },
      emulatedUserAgent:
        "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/136.0.0.0 Mobile/15E148 Safari/604.1",
    });
  }
}
