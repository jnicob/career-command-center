import { describe, expect, it } from "vitest";

import { getLocalIsoDate } from "./date";
import { isSafeHttpUrl } from "./url";

describe("URL and local date utilities", () => {
  it("allows only http and https URLs", () => {
    expect(isSafeHttpUrl("https://example.com/jobs/1")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:8000")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("file:///etc/passwd")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,hi")).toBe(false);
    expect(isSafeHttpUrl("not-a-url")).toBe(false);
    expect(isSafeHttpUrl(null)).toBe(false);
  });

  it("formats local civil date as YYYY-MM-DD without UTC drift", () => {
    const localMidnight = new Date(2026, 11, 4, 0, 15, 0);
    expect(getLocalIsoDate(localMidnight)).toBe("2026-12-04");
  });
});
