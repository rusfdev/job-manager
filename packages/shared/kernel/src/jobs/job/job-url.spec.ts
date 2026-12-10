import { describe, expect, it } from "vitest";
import { JobUrlSchema } from "./job-url.js";

interface EquivalenceGroup {
  readonly canonical: string;
  readonly variants: readonly string[];
}

const EQUIVALENCE_GROUPS: readonly EquivalenceGroup[] = [
  {
    canonical: "https://example.com/jobs/1",
    variants: [
      "https://example.com/jobs/1",
      "HTTPS://example.com/jobs/1",
      "https://www.example.com/jobs/1",
      "https://EXAMPLE.com/jobs/1",
      "https://example.com/jobs/1/",
      "https://example.com/jobs/1//",
      "https://example.com/jobs/1?utm_source=tg&fbclid=abc",
      "https://example.com/jobs/1?id=42",
      "https://example.com/jobs/1#apply",
      "https://example.com:443/jobs/1",
      "HTTPS://WWW.Example.com:443/jobs/1/?utm_source=tg#apply",
    ],
  },
  {
    canonical: "https://example.com/",
    variants: [
      "https://example.com",
      "https://www.example.com/",
      "https://example.com/?ref=tg#top",
    ],
  },
  {
    canonical: "https://example.com:8443/jobs/1",
    variants: ["https://www.example.com:8443/jobs/1", "https://example.com:8443/jobs/1/"],
  },
];

const UNCHANGED_URLS = [
  "https://example.com/Jobs/1",
  "https://jobs.example.com/jobs/1",
  "https://wwwexample.com/jobs/1",
];

const INVALID_URLS = [
  "http://example.com/jobs/1",
  "http://www.example.com:80/jobs/1",
  "",
  "   ",
  "not a url",
  "example.com/jobs/1",
  "/jobs/1",
  "//example.com/jobs/1",
  "https//example.com",
  "https://",
  "https://exa mple.com",
  "http://[::1",
  "ftp://example.com/jobs/1",
  "ws://example.com/jobs/1",
  "file:///etc/passwd",
  "mailto:hr@example.com",
  "javascript:alert(1)",
  "data:text/html,hi",
  "chrome://settings",
];

const EQUIVALENT_VARIANTS = EQUIVALENCE_GROUPS.flatMap(({ canonical, variants }) =>
  variants.map((variant) => ({ canonical, variant })),
);

const CANONICAL_VALUES = EQUIVALENCE_GROUPS.map(({ canonical }) => canonical);

describe("JobUrl", () => {
  it.each(EQUIVALENT_VARIANTS)("parses $variant into $canonical", ({ canonical, variant }) => {
    const url = JobUrlSchema.parse(variant);
    expect(url).toBe(canonical);
  });

  it.each(UNCHANGED_URLS)("keeps %s unchanged", (input) => {
    const url = JobUrlSchema.parse(input);
    expect(url).toBe(input);
  });

  it.each(CANONICAL_VALUES)("parses its own output %s to the same value", (canonical) => {
    const first = JobUrlSchema.parse(canonical);
    const second = JobUrlSchema.parse(first);
    expect(first).toBe(second);
  });

  it.each(INVALID_URLS)("rejects %s", (input) => {
    const result = JobUrlSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});
