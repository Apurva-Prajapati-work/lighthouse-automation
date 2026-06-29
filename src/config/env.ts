import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export interface EnvConfig {
  port: number;
  reportsDir: string;
  logLevel: LogLevel;
  headless: boolean;
  cdpPort: number;
}

function parsePort(value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT: ${value ?? ""}. Must be an integer between 1 and 65535.`);
  }

  return parsed;
}

function parseLogLevel(value: string | undefined): LogLevel {
  const normalized = (value ?? "info").toLowerCase();

  if (!LOG_LEVELS.includes(normalized as LogLevel)) {
    throw new Error(`Invalid LOG_LEVEL: ${value}. Must be one of: ${LOG_LEVELS.join(", ")}.`);
  }

  return normalized as LogLevel;
}

function parseHeadless(value: string | undefined): boolean {
  const normalized = (value ?? "true").toLowerCase();

  if (["false", "0", "no"].includes(normalized)) {
    return false;
  }

  if (["true", "1", "yes"].includes(normalized)) {
    return true;
  }

  throw new Error(`Invalid HEADLESS: ${value}. Must be true/false, 1/0, or yes/no.`);
}

function resolveReportsDir(value: string | undefined): string {
  const reportsDir = path.resolve(process.cwd(), value ?? "./reports");

  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  return reportsDir;
}

export function loadEnvConfig(): EnvConfig {
  return {
    port: parsePort(process.env.PORT, 3000),
    reportsDir: resolveReportsDir(process.env.REPORTS_DIR),
    logLevel: parseLogLevel(process.env.LOG_LEVEL),
    headless: parseHeadless(process.env.HEADLESS),
    cdpPort: parsePort(process.env.CDP_PORT, 9222),
  };
}
