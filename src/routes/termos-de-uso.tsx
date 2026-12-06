import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpenCheck } from "lucide-react";

export const Route = createFileRoute("/termos-de-uso")({
  head: () => ({
    meta: [
      { title: "Termos de Uso — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Conheça as orientações de uso da Escola Oceano Profundo de Deus." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ocean-glow transition hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Voltar para a Escola
      </Link>
      <header className="mt-8 rounded-3xl border border-border bg-gradient-to-br from-secondary/35 to-card p-6 sm:p-9">
        <BookOpenCheck aria-hidden="true" className="h-8 w-8 text-gold-reward" />
        <h1 className="mt-4 text-3xl font-bold text-foreground sm:text-4xl">Termos de Uso</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Um combinado simples para que todos possam estudar com tranquilidade e respeito.
        </p>
      </header>

      <div className="mt-8 space-y-7 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Sobre a Escola</h2>
          <p className="mt-2">A Escola Oceano Profundo de Deus é um espaço digital de estudos bíblicos criado pelo Pastor Diego Ribeiro. O acesso atual aos recursos e conteúdos disponíveis é gratuito e destinado ao aprendizado e à reflexão cristã.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Sua conta</h2>
          <p className="mt-2">É necessário criar uma conta para acessar o app, salvar o progresso das aulas e guardar anotações. Informe dados corretos e mantenha suas credenciais em segurança. Não compartilhe sua conta de forma que comprometa sua segurança ou a experiência de outras pessoas.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Conteúdos, vídeos e certificados</h2>
          <p className="mt-2">Os vídeos são fornecidos pelo YouTube e podem depender da disponibilidade e das regras dessa plataforma. Respeite os direitos dos autores e não copie ou redistribua conteúdos sem autorização. Os certificados emitidos pela Escola registram a conclusão de uma série dentro do app; não são diplomas nem qualificações acadêmicas oficiais.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Uso respeitoso e disponibilidade</h2>
          <p className="mt-2">Use os recursos de modo respeitoso, sem tentar prejudicar o app, acessar áreas sem autorização ou interferir na experiência de outros alunos. Buscamos manter a Escola disponível e funcionando bem, mas podem ocorrer pausas para manutenção ou por falhas de serviços externos.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Dúvidas</h2>
          <p className="mt-2">Se precisar de ajuda sobre estes termos, entre em contato: <strong className="font-medium text-foreground">[adicione o e-mail de contato da escola]</strong>.</p>
        </section>
      </div>
    </main>
  );
}
