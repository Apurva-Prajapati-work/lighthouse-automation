import { createHash } from "crypto";
import type { DeviceName } from "../types/device";

export function urlToSlug(url: string): string {
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.replace(/\/$/, "") || "/";

    if (pathname === "/") {
      return "homepage";
    }

    const slug = pathname
      .slice(1)
      .split("/")
      .filter(Boolean)
      .join("-")
      .replace(/[^a-zA-Z0-9-_]/g, "-")
      .toLowerCase();

    return slug || parsed.hostname.replace(/\./g, "-") || "page";
  } catch {
    return "page";
  }
}

function shortHash(value: string): string {
  return createHash("sha1").update(value).digest("hex").slice(0, 6);
}

export function deviceSlug(base: string, device: DeviceName): string {
  return `${base}-${device}`;
}

export function uniqueSlug(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }

  let attempt = 0;
  let candidate: string;

  do {
    const suffix = shortHash(`${base}:${attempt}`);
    candidate = `${base}-${suffix}`;
    attempt += 1;
  } while (used.has(candidate));

  used.add(candidate);
  return candidate;
}
