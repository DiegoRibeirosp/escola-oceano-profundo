import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/politica-de-privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Entenda como a Escola Oceano Profundo de Deus utiliza os dados necessários para oferecer seus recursos de estudo." },
    ],
  }),
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ocean-glow transition hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Voltar para a Escola
      </Link>
      <header className="mt-8 rounded-3xl border border-border bg-gradient-to-br from-secondary/35 to-card p-6 sm:p-9">
        <ShieldCheck aria-hidden="true" className="h-8 w-8 text-gold-reward" />
        <h1 className="mt-4 text-3xl font-bold text-foreground sm:text-4xl">Política de Privacidade</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Queremos cuidar da sua jornada de estudo com respeito e clareza. Esta página explica quais dados o app utiliza e para quê.
        </p>
      </header>

      <div className="mt-8 space-y-7 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Quais dados são utilizados</h2>
          <p className="mt-2">Para criar e manter sua conta, o app utiliza seu nome e e-mail. Também salva informações necessárias aos recursos de estudo, como aulas assistidas, progresso, medalhas e anotações que você decide registrar. Sua senha é tratada pelo serviço de autenticação e não fica visível no app.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Como usamos essas informações</h2>
          <p className="mt-2">Os dados são usados para permitir seu acesso, lembrar onde parou, guardar suas anotações, acompanhar conquistas e preparar certificados de conclusão. A infraestrutura utiliza Supabase para autenticação e armazenamento dos dados do app. As aulas podem exibir vídeos incorporados do YouTube, que aplica as próprias práticas de privacidade quando você interage com o player.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Seus cuidados e seus direitos</h2>
          <p className="mt-2">Mantenha seus dados de acesso protegidos e use uma senha segura. A legislação brasileira prevê direitos como confirmar o tratamento, acessar e corrigir dados e solicitar sua eliminação nas hipóteses aplicáveis. Para conhecer os direitos previstos na LGPD, consulte a <a className="text-ocean-glow underline underline-offset-4 hover:text-foreground" href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm" target="_blank" rel="noreferrer">Lei Geral de Proteção de Dados</a>.</p>
          <p className="mt-2">Para dúvidas ou solicitações sobre seus dados, fale com a escola: <strong className="font-medium text-foreground">[adicione o e-mail para solicitações de privacidade]</strong>.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Atualizações</h2>
          <p className="mt-2">Esta política poderá ser atualizada para refletir mudanças no app ou em seus recursos. A versão mais recente ficará disponível nesta página.</p>
        </section>
      </div>
    </main>
  );
}
