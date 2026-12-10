import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Play, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getLessonThumbnail } from "@/lib/videos";
import { isDrawingBibleSeries } from "@/lib/rewards";

export const Route = createFileRoute("/kids")({
  head: () => ({ meta: [{ title: "Sala Kids — Escola Oceano Profundo de Deus" }, { name: "description", content: "Desenhos bíblicos para crianças." }] }),
  component: KidsPage,
});

const colors = ["from-pink-400 to-orange-300", "from-sky-400 to-emerald-300", "from-violet-400 to-pink-300", "from-amber-300 to-lime-300"];

function KidsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["kids-lessons"],
    queryFn: async () => {
      const [{ data: series }, { data: lessons }] = await Promise.all([
        supabase.from("series").select("id,title"),
        supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
      ]);
      const ids = new Set((series ?? []).filter((s) => isDrawingBibleSeries(s.title)).map((s) => s.id));
      return (lessons ?? []).filter((l) => ids.has(l.series_id));
    },
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 rounded-3xl bg-linear-to-r from-yellow-300 via-pink-400 to-sky-400 p-6 text-center text-slate-900 shadow-xl">
        <Star className="mx-auto mb-2 h-10 w-10 animate-bounce" />
        <h1 className="font-display text-4xl font-bold">Sala Kids</h1>
        <p className="mt-1 text-lg font-medium">Histórias da Bíblia em desenho!</p>
      </div>
      {isLoading ? <p className="text-center">Carregando...</p> : !data?.length ? (
        <p className="text-center text-lg">Nenhum desenho ainda. Volte logo! 🌈</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((l, i) => (
            <Link key={l.id} to="/aula/$lessonId" params={{ lessonId: l.id }} className={`group block overflow-hidden rounded-3xl bg-linear-to-br ${colors[i % colors.length]} p-2 shadow-lg transition-transform hover:scale-105`}>
              <div className="relative aspect-video overflow-hidden rounded-2xl">
                <img src={getLessonThumbnail(l)} alt={l.title} loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-pink-500 shadow-lg"><Play className="h-8 w-8 fill-current" /></span>
              </div>
              <p className="px-2 py-3 text-center text-xl font-bold text-slate-900">{l.title}</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
