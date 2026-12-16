import fs from "fs";
import { largestPerformanceDrop } from "../services/audit/ScoreCompare";
import type { AuditSummary } from "../types/audit";

function loadSummary(file: string): AuditSummary {
  return JSON.parse(fs.readFileSync(file, "utf-8")) as AuditSummary;
}

const currentFile = process.argv[2];
const previousFile = process.argv[3];

if (!currentFile || !previousFile) {
  console.error(
    "Usage: tsx src/scripts/compare-runs.ts <current-summary.json> <previous-summary.json>"
  );
  process.exit(1);
}

const current = loadSummary(currentFile);
const previous = loadSummary(previousFile);
const drop = largestPerformanceDrop(current.pages, previous.pages);

console.log(JSON.stringify(drop, null, 2));
