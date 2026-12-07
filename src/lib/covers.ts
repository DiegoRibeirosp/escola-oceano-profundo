import { getSignedStudyCoverUrls } from "@/lib/covers.functions";

export const STUDY_COVERS_BUCKET = "study-covers";
export const STUDY_COVER_MAX_BYTES = 5 * 1024 * 1024;
export const STUDY_COVER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function isExternalCoverUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export function getSeriesCoverUrl(series: { cover_url: string; cover_display_url?: string }): string {
  return series.cover_display_url || (isExternalCoverUrl(series.cover_url) ? series.cover_url : "");
}

export async function resolveSeriesCoverUrls<T extends { cover_url: string }>(series: T[]) {
  const storedPaths = series.map((item) => item.cover_url).filter((value) => value && !isExternalCoverUrl(value));
  if (storedPaths.length === 0) {
    return series.map((item) => ({ ...item, cover_display_url: item.cover_url }));
  }

  try {
    const signedUrls = await getSignedStudyCoverUrls({ data: { paths: storedPaths } });
    return series.map((item) => ({
      ...item,
      cover_display_url: isExternalCoverUrl(item.cover_url) ? item.cover_url : signedUrls[item.cover_url] || "",
    }));
  } catch {
    return series.map((item) => ({
      ...item,
      cover_display_url: isExternalCoverUrl(item.cover_url) ? item.cover_url : "",
    }));
  }
}
