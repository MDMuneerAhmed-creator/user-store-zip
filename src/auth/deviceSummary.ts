/**
 * User-Agent values are spoofable display hints. This helper intentionally emits
 * only broad browser/platform labels and never treats them as an identity signal.
 */
export function summarizeUserAgent(value: string | null | undefined): string {
  if (!value || value.length > 512) return "Unknown device";
  const browser = /Edg(?:A|iOS)?\//.test(value) ? "Edge"
    : /(?:Firefox|FxiOS)\//.test(value) ? "Firefox"
      : /(?:Chrome|CriOS)\//.test(value) ? "Chrome"
        : /Safari\//.test(value) && /Version\//.test(value) ? "Safari"
          : "Unknown browser";
  const platform = /iPhone|iPad|iPod/.test(value) ? "iOS"
    : /Android/.test(value) ? "Android"
      : /Windows NT/.test(value) ? "Windows"
        : /Mac OS X|Mac_PowerPC/.test(value) ? "macOS"
          : /Linux/.test(value) ? "Linux"
            : "device";
  return browser === "Unknown browser" && platform === "device" ? "Unknown device" : `${browser} on ${platform}`;
}
