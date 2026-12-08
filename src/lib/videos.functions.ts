import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { LESSON_VIDEOS_BUCKET } from "@/lib/videos";

export const getSignedLessonVideoUrl = createServerFn({ method: "POST" })
  .inputValidator((input: { lessonId: string }) => ({ lessonId: z.string().uuid().parse(input?.lessonId) }))
  .handler(async ({ data }): Promise<string> => {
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
