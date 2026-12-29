export interface TinkercadParseResult {
  isValid: boolean;
  originalUrl: string;
  embedUrl: string | null;
  openUrl: string | null;
  thingId: string | null;
  error?: string;
}

const ALLOWED_TINKERCAD_HOSTS = new Set(["tinkercad.com", "www.tinkercad.com"]);

/**
 * Strictly validates that a URL points to tinkercad.com or www.tinkercad.com
 * (rejecting spoofs like tinkercad.com.evil.com or javascript: URIs).
 * Extracts `/things/{id}` and converts it to a safe Tinkercad embed URL.
 */
export function parseTinkercadUrl(raw: string): TinkercadParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      isValid: true,
      originalUrl: "",
      embedUrl: null,
      openUrl: null,
      thingId: null,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      isValid: false,
      originalUrl: trimmed,
      embedUrl: null,
      openUrl: null,
      thingId: null,
      error: "Please enter a valid URL starting with https://www.tinkercad.com/...",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      isValid: false,
      originalUrl: trimmed,
      embedUrl: null,
      openUrl: null,
      thingId: null,
      error: "Only https:// Tinkercad links are allowed.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_TINKERCAD_HOSTS.has(host)) {
    return {
      isValid: false,
      originalUrl: trimmed,
      embedUrl: null,
      openUrl: null,
      thingId: null,
      error: "URL must be hosted on tinkercad.com or www.tinkercad.com.",
    };
  }

  // Upgrade http -> https for safe embedding
  const safeOpenUrl = `https://www.tinkercad.com${parsed.pathname}${parsed.search}`;

  // Already an embed URL: /embed/{id}
  const embedMatch = parsed.pathname.match(/^\/embed\/([A-Za-z0-9_-]+)/);
  if (embedMatch) {
    const thingId = embedMatch[1];
    return {
      isValid: true,
      originalUrl: trimmed,
      embedUrl: `https://www.tinkercad.com/embed/${thingId}?editbtn=1`,
      openUrl: `https://www.tinkercad.com/things/${thingId}`,
      thingId,
    };
  }

  // Standard project URL: /things/{id} or /things/{id}-slug
  const thingsMatch = parsed.pathname.match(/^\/things\/([A-Za-z0-9]+)/);
  if (thingsMatch) {
    const thingId = thingsMatch[1];
    return {
      isValid: true,
      originalUrl: trimmed,
      embedUrl: `https://www.tinkercad.com/embed/${thingId}?editbtn=1`,
      openUrl: safeOpenUrl,
      thingId,
    };
  }

  // Valid tinkercad.com URL, but couldn't identify a thing ID to iframe
  return {
    isValid: true,
    originalUrl: trimmed,
    embedUrl: null,
    openUrl: safeOpenUrl,
    thingId: null,
  };
}
