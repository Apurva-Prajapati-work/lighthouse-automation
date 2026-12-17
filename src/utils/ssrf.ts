import dns from "dns/promises";
import net from "net";

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfBlockedError";
  }
}

function normalizeIpv4(ip: string): string | null {
  if (net.isIPv4(ip)) {
    return ip;
  }

  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice("::ffff:".length);

    if (net.isIPv4(mapped)) {
      return mapped;
    }
  }

  return null;
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((part) => Number(part));

  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return true;
  }

  const [a, b] = parts;

  if (a === 0 || a === 10 || a === 127) {
    return true;
  }

  if (a === 100 && b >= 64 && b <= 127) {
    return true;
  }

  if (a === 169 && b === 254) {
    return true;
  }

  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }

  if (a === 192 && b === 168) {
    return true;
  }

  if (a >= 224) {
    return true;
  }

  return false;
}

function isBlockedIp(address: string): boolean {
  const ipv4 = normalizeIpv4(address);

  if (ipv4) {
    return isBlockedIpv4(ipv4);
  }

  if (net.isIPv6(address)) {
    const lower = address.toLowerCase();

    if (lower === "::1" || lower === "::") {
      return true;
    }

    if (lower.startsWith("fc") || lower.startsWith("fd")) {
      return true;
    }

    if (lower.startsWith("fe80")) {
      return true;
    }
  }

  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");

  if (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized === "metadata.google.internal"
  ) {
    return true;
  }

  return false;
}

async function assertResolvedAddressIsPublic(hostname: string): Promise<void> {
  if (isBlockedHostname(hostname)) {
    throw new SsrfBlockedError(`Blocked hostname: ${hostname}`);
  }

  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new SsrfBlockedError(`Blocked IP address: ${hostname}`);
    }

    return;
  }

  const results = await dns.lookup(hostname, { all: true, verbatim: true });

  if (results.length === 0) {
    throw new SsrfBlockedError(`Could not resolve hostname: ${hostname}`);
  }

  for (const { address } of results) {
    if (isBlockedIp(address)) {
      throw new SsrfBlockedError(`Hostname resolves to blocked address: ${hostname}`);
    }
  }
}

export async function assertPublicHttpUrl(urlString: string): Promise<URL> {
  let parsed: URL;

  try {
    parsed = new URL(urlString);
  } catch {
    throw new SsrfBlockedError(`Invalid URL: ${urlString}`);
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new SsrfBlockedError(`Unsupported URL protocol: ${parsed.protocol}`);
  }

  await assertResolvedAddressIsPublic(parsed.hostname);

  return parsed;
}