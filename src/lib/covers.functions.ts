import { createServerFn } from "@tanstack/react-start";

const STUDY_COVERS_BUCKET = "study-covers";

function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export const getSignedStudyCoverUrls = createServerFn({ method: "POST" })
  .inputValidator((input: { paths: string[] }) => {
    const paths = Array.isArray(input?.paths)
      ? input.paths.filter((p): p is string => typeof p === "string" && p.length > 0 && !isExternalUrl(p))
      : [];
    return { paths: Array.from(new Set(paths)).slice(0, 100) };
  })
  .handler(async ({ data }): Promise<Record<string, string>> => {
    if (data.paths.length === 0) return {};

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: seriesRows, error: seriesError } = await supabaseAdmin
      .from("series")
      .select("cover_url")
      .in("cover_url", data.paths);

    if (seriesError || !seriesRows || seriesRows.length === 0) return {};

    const allowedPaths = Array.from(
      new Set(
        seriesRows
          .map((row) => row.cover_url)
          .filter((value): value is string => Boolean(value) && !isExternalUrl(value)),
      ),
    );
    if (allowedPaths.length === 0) return {};

    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from(STUDY_COVERS_BUCKET)
      .createSignedUrls(allowedPaths, 60 * 60);

    if (signedError || !signedData) return {};

    const result: Record<string, string> = {};
    for (const item of signedData) {
      if (item.path && item.signedUrl) {
        result[item.path] = item.signedUrl;
      }
    }
    return result;
  });