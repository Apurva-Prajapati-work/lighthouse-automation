import type { IBrowserManager } from "../../core/interfaces/IBrowserManager";
import type { LighthouseResult } from "../../types/lighthouse";
import { LighthouseResultMapper, type LighthouseReport } from "./LighthouseResultMapper";

export class LighthouseAuditor {
  constructor(
    private readonly browserManager: IBrowserManager,
    private readonly resultMapper: LighthouseResultMapper = new LighthouseResultMapper(),
  ) {}

  async audit(url: string): Promise<LighthouseResult> {
    const parsedUrl = this.resultMapper.validateUrl(url);
    const auditUrl = parsedUrl.toString();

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
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Lighthouse audit failed for ${auditUrl} on CDP port ${port}: ${message}`,
        { cause: error }
      );
    }

    if (!runnerResult?.lhr) {
      throw new Error(`Lighthouse returned no report for ${auditUrl}`);
    }

    const lhr = runnerResult.lhr as unknown as LighthouseReport;

    return this.resultMapper.map(
      lhr,
      auditUrl,
      runnerResult.lhr as unknown as Record<string, unknown>
    );
  }
}
