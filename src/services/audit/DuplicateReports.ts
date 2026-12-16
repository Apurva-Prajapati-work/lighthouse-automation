import fs from "fs";
import type { AuditPageResult } from "../../types/audit";

/**
 * Pairs of pages whose saved Lighthouse JSON reports are byte-for-byte identical.
 */
export function findIdenticalReports(pages: AuditPageResult[]): Array<[string, string]> {
  const bodies = pages.map((page) => fs.readFileSync(page.reportPaths.json, "utf-8"));
  const matches: Array<[string, string]> = [];

  for (let i = 0; i < pages.length; i += 1) {
    for (let j = i + 1; j < pages.length; j += 1) {
      if (bodies[i] === bodies[j]) {
        matches.push([pages[i].url, pages[j].url]);
      }
    }
  }

  return matches;
}
