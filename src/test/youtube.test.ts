import { describe, it, expect } from "vitest";
import { extractYouTubeId, formatTimestamp } from "@/lib/youtube";

describe("youtube helpers", () => {
  it("extracts ID from watch, short, embed and raw IDs", () => {
    expect(extractYouTubeId("https://www.youtube.com/watch?v=M7lc1UVf-VE")).toBe("M7lc1UVf-VE");
    expect(extractYouTubeId("https://youtu.be/aqz-KE-bpKQ?si=123")).toBe("aqz-KE-bpKQ");
    expect(extractYouTubeId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeId("M7lc1UVf-VE")).toBe("M7lc1UVf-VE");
  });

  it("formats timestamps accurately", () => {
    expect(formatTimestamp(0)).toBe("00:00");
    expect(formatTimestamp(135)).toBe("02:15");
    expect(formatTimestamp(3661)).toBe("1:01:01");
  });
});