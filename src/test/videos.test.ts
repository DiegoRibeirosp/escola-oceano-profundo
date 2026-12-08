import { describe, expect, it } from "vitest";
import {
  getLessonThumbnail,
  getLessonVideoExtension,
  LESSON_VIDEO_MAX_BYTES,
  validateLessonVideoFile,
} from "@/lib/videos";

describe("lesson video helpers", () => {
  it("accepts the phone video formats and chooses safe file extensions", () => {
    expect(getLessonVideoExtension("video/mp4")).toBe("mp4");
    expect(getLessonVideoExtension("video/quicktime")).toBe("mov");
    expect(getLessonVideoExtension("video/webm")).toBe("webm");
    expect(getLessonVideoExtension("video/x-m4v")).toBe("m4v");
  });

  it("rejects files above the 500 MB upload limit", () => {
    expect(validateLessonVideoFile({ type: "video/mp4", size: LESSON_VIDEO_MAX_BYTES })).toBeNull();
    expect(validateLessonVideoFile({ type: "video/mp4", size: LESSON_VIDEO_MAX_BYTES + 1 })).toContain("500 MB");
  });

  it("rejects non-video and unsupported video formats", () => {
    expect(validateLessonVideoFile({ type: "image/jpeg", size: 1000 })).toContain("MP4");
    expect(validateLessonVideoFile({ type: "video/avi", size: 1000 })).toContain("WebM");
  });

  it("uses a local cover for uploads and YouTube thumbnails for linked videos", () => {
    expect(getLessonThumbnail({ youtube_id: "", video_path: "series/video.mp4" })).toBe("/og-escola.svg");
    expect(getLessonThumbnail({ youtube_id: "M7lc1UVf-VE", video_path: null })).toContain("M7lc1UVf-VE");
  });
});
