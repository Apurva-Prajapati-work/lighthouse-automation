import fs from "fs";
import { findIdenticalReports } from "../services/audit/DuplicateReports";
import type { AuditSummary } from "../types/audit";

const summaryFile = process.argv[2];

if (!summaryFile) {
  console.error("Usage: tsx src/scripts/find-duplicate-reports.ts <summary.json>");
  process.exit(1);
}

const summary = JSON.parse(fs.readFileSync(summaryFile, "utf-8")) as AuditSummary;
const matches = findIdenticalReports(summary.pages);

console.log(JSON.stringify(matches, null, 2));
