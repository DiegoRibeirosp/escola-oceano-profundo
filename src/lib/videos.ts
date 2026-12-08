import { getYouTubeThumbnail } from "@/lib/youtube";

export const LESSON_VIDEOS_BUCKET = "lesson-videos";
export const LESSON_VIDEO_MAX_BYTES = 500 * 1024 * 1024;
export const LESSON_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"] as const;

const VIDEO_EXTENSIONS: Record<(typeof LESSON_VIDEO_TYPES)[number], string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "video/x-m4v": "m4v",
};

export function getLessonVideoExtension(mimeType: string): string | null {
  return VIDEO_EXTENSIONS[mimeType as (typeof LESSON_VIDEO_TYPES)[number]] ?? null;
}

export function validateLessonVideoFile(file: { type: string; size: number }): string | null {
  if (!getLessonVideoExtension(file.type)) {
    return "Escolha um vídeo MP4, MOV, M4V ou WebM.";
  }
  if (file.size > LESSON_VIDEO_MAX_BYTES) {
    return "O vídeo deve ter no máximo 500 MB.";
  }
  return null;
}

export function isUploadedLesson(lesson: { video_path: string | null }): boolean {
  return Boolean(lesson.video_path);
}

export function getLessonThumbnail(lesson: { youtube_id: string; video_path?: string | null }): string {
  return lesson.video_path || !lesson.youtube_id ? "/og-escola.svg" : getYouTubeThumbnail(lesson.youtube_id);
}
