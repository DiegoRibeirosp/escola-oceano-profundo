import { useState, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { traduzirErroAuth, validarSenhaForte } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Defina uma nova senha para sua conta." },
      { property: "og:title", content: "Redefinir senha — Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Defina uma nova senha para sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [isRecovery, setIsRecovery] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) {
      setIsRecovery(true);
    }
  }, []);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    const senhaError = validarSenhaForte(password);
    if (senhaError) {
      toast.error(senhaError);
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Senha atualizada com sucesso!");
      await navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(traduzirErroAuth(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-foreground">Nova senha</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isRecovery ? "Digite sua nova senha abaixo." : "Abra o link de recuperação enviado ao seu e-mail para continuar."}
        </p>
        <form onSubmit={handleReset} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">Nova senha</Label>
            <Input
              id="newPassword"
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
            />
            <p className="text-xs text-muted-foreground">
              Escolha uma senha mais forte (evite 123456 ou sequências fáceis).
            </p>
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Salvando..." : "Atualizar senha"}
          </Button>
        </form>
      </div>
    </div>
  );
}
