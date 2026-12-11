import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LESSON_VIDEOS_BUCKET } from "@/lib/videos";

export const getSignedLessonVideoUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { lessonId: string }) => ({ lessonId: z.string().uuid().parse(input?.lessonId) }))
  .handler(async ({ data, context }): Promise<string> => {
    // Require a verified Supabase session and confirm the lesson is readable
    // under the caller's RLS permissions before using the service-role client.
    const { data: lessonAccess, error: accessError } = await context.supabase
      .from("lessons")
      .select("id")
      .eq("id", data.lessonId)
      .maybeSingle();

    if (accessError || !lessonAccess) return "";

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lesson, error } = await supabaseAdmin
      .from("lessons")
      .select("video_path")
      .eq("id", data.lessonId)
      .maybeSingle();

    if (error || !lesson?.video_path) return "";

    const { data: signed, error: signedError } = await supabaseAdmin.storage
      .from(LESSON_VIDEOS_BUCKET)
      .createSignedUrl(lesson.video_path, 60 * 60 * 2);

    return signedError ? "" : signed.signedUrl;
  });
