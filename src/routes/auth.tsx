import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Waves, Mail, Lock, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { traduzirErroAuth, validarEmail, validarSenhaForte } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Acesse sua conta de aluno ou administrador na Escola Oceano Profundo de Deus." },
      { property: "og:title", content: "Entrar — Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Acesse sua conta de aluno ou administrador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    mode: search["mode"] === "signup" ? "signup" as const : undefined,
  }),
  component: AuthPage,
});

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.2-2.1 3.7-5.1 3.7-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.3 0 10.1 0 12s.5 3.7 1.3 5.4l3.9-3z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.9 3.6-4.9 6.8-4.9z" />
    </svg>
  );
}

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { mode: requestedMode } = Route.useSearch();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(requestedMode ?? "login");
  useEffect(() => {
    if (requestedMode) setMode(requestedMode);
  }, [requestedMode]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);

  if (user) {
    void navigate({ to: "/", replace: true });
    return null;
  }

  async function handleGoogleSignIn() {
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
      // O Supabase redireciona para o Google; ao voltar, a sessão já entra direto.
    } catch (err) {
      toast.error(traduzirErroAuth(err));
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setConfirmMessage(null);

    const emailError = validarEmail(email);
    if (emailError) {
      toast.error(emailError);
      return;
    }
    if (mode !== "forgot") {
      const senhaError = validarSenhaForte(password);
      if (mode === "signup" && senhaError) {
        toast.error(senhaError);
        return;
      }
      if (mode === "login" && password.length < 6) {
        toast.error("A senha tem pelo menos 6 caracteres. Confira se foi digitada corretamente.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        toast.success("Bem-vindo de volta à Escola Oceano Profundo!");
        await navigate({ to: "/", replace: true });
      } else if (mode === "signup") {
        if (!fullName.trim()) {
          toast.error("Informe seu nome completo para o certificado.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim() },
          },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Conta criada com sucesso! Você já entrou.");
          await navigate({ to: "/", replace: true });
          return;
        }
        // Entrada imediata: se o projeto Supabase estiver com a confirmação
        // de e-mail desligada, o login com a senha recém-criada já funciona.
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (!loginError && loginData.session) {
          toast.success("Conta criada com sucesso! Você já entrou.");
          await navigate({ to: "/", replace: true });
          return;
        }
        setConfirmMessage(
          "Conta criada! Enviamos um link de confirmação para o seu e-mail. " +
            "Se a escola desligar a confirmação de e-mail no Supabase, você entra na hora, sem precisar clicar no link."
        );
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setConfirmMessage("Enviamos um link de redefinição de senha para o seu e-mail. Confira também a pasta de spam.");
      }
    } catch (err) {
      toast.error(traduzirErroAuth(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="pointer-events-none absolute top-16 left-1/3 h-72 w-72 rounded-full bg-primary/20 blur-3xl ocean-float" />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/20 text-ocean-glow ring-1 ring-ocean-glow/40">
            <Waves className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-foreground">
            {mode === "login" ? "Entrar na Escola" : mode === "signup" ? "Criar conta de Aluno" : "Recuperar senha"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Salve suas anotações, acompanhe sua sequência e emita certificados.
          </p>
        </div>

        {confirmMessage && (
          <div className="mb-5 rounded-xl border border-ocean-glow/40 bg-primary/15 p-3.5 text-sm text-ocean-glow">
            {confirmMessage}
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={handleGoogleSignIn}
          disabled={googleLoading || submitting}
          className="mb-4 flex w-full items-center justify-center gap-2"
        >
          <GoogleIcon />
          {googleLoading ? "Abrindo o Google..." : "Entrar com Google"}
        </Button>

        <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          ou use seu e-mail
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Nome completo (aparece no certificado)</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="pl-9"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="pl-9"
                required
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div className="space-y-1.5">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  className="pl-9"
                  required
                />
              </div>
              {mode === "signup" && (
                <p className="text-xs text-muted-foreground">
                  Escolha uma senha mais forte (evite 123456 ou sequências fáceis).
                </p>
              )}
            </div>
          )}

          <Button type="submit" disabled={submitting} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
            {submitting
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : mode === "signup"
                  ? "Criar conta"
                  : "Enviar link de recuperação"}
          </Button>
        </form>

        {mode === "signup" && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Ao criar a conta, você já entra direto — sem esperar e-mail.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2 text-center text-sm text-muted-foreground">
          {mode === "login" ? (
            <>
              <button type="button" onClick={() => setMode("signup")} className="text-ocean-glow hover:underline">
                Não tem conta? Cadastre-se como aluno
              </button>
              <button type="button" onClick={() => setMode("forgot")} className="hover:text-foreground">
                Esqueci minha senha
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode("login")} className="text-ocean-glow hover:underline">
              Já tem conta? Entrar agora
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
