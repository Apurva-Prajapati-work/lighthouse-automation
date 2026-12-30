import type { IBrowserManager } from "../../core/interfaces/IBrowserManager";
import type { IDeviceProfile } from "../../core/interfaces/IDeviceProfile";
import type { LighthouseResult } from "../../types/lighthouse";
import { LighthouseResultMapper, type LighthouseReport } from "./LighthouseResultMapper";
import { MobileProfile } from "./devices/MobileProfile";

export class LighthouseAuditor {
  constructor(
    private readonly browserManager: IBrowserManager,
    private readonly resultMapper: LighthouseResultMapper = new LighthouseResultMapper(),
  ) {}

  async audit(
    url: string,
    profile: IDeviceProfile = new MobileProfile()
  ): Promise<LighthouseResult> {
    const parsedUrl = this.resultMapper.validateUrl(url);
    const auditUrl = parsedUrl.toString();
    const settings = profile.getSettings();

    await this.browserManager.launch();
    const port = this.browserManager.getCdpPort();

    const { default: lighthouse } = await import("lighthouse");

    let runnerResult;

    try {
      runnerResult = await lighthouse(auditUrl, {
        port,
        output: "json",
        logLevel: "error",
        onlyCategories: ["performance", "accessibility", "seo", "best-practices"],
        formFactor: settings.formFactor,
        screenEmulation: settings.screenEmulation,
        throttling: settings.throttling,
        emulatedUserAgent: settings.emulatedUserAgent,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Lighthouse audit failed for ${auditUrl} (${profile.getName()}) on CDP port ${port}: ${message}`,
        { cause: error }
      );
    }

    if (!runnerResult?.lhr) {
      throw new Error(`Lighthouse returned no report for ${auditUrl} (${profile.getName()})`);
    }

    const lhr = runnerResult.lhr as unknown as LighthouseReport;

    return this.resultMapper.map(
      lhr,
      auditUrl,
      runnerResult.lhr as unknown as Record<string, unknown>,
      profile.getName()
    );
  }
}
