// Mensagens de autenticação em português claro.
// Mantém detalhes técnicos no console para diagnóstico da equipe, sem mostrá-los ao aluno.
export function traduzirErroAuth(err: unknown): string {
  const detail = err && typeof err === "object" ? err as { message?: unknown; code?: unknown; status?: unknown } : {};
  const raw = typeof detail.message === "string" ? detail.message : err instanceof Error ? err.message : String(err ?? "");
  const msg = raw.toLowerCase();
  const code = typeof detail.code === "string" ? detail.code.toLowerCase() : "";

  if (msg.includes("invalid login credentials") || msg.includes("invalid email or password")) return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
  if (msg.includes("email not confirmed") || msg.includes("email link is invalid") || msg.includes("confirmation")) return "Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada e a pasta de spam.";
  if (msg.includes("user already registered") || msg.includes("already registered") || msg.includes("user already exists")) return "Esse e-mail já tem uma conta. Toque em “Já tem conta? Entrar agora” para entrar ou recupere sua senha.";
  if (msg.includes("password should be at least") || msg.includes("password is too short") || msg.includes("weak password") || code === "weak_password") return "A senha não atende aos requisitos. Use pelo menos 6 caracteres e evite sequências fáceis.";
  if (msg.includes("invalid email") || msg.includes("unable to validate email") || code === "email_address_invalid") return "Confira se o endereço de e-mail foi digitado corretamente.";
  if (msg.includes("too many requests") || msg.includes("rate limit") || code.includes("rate_limit") || code === "over_request_rate_limit") return "Muitas tentativas em pouco tempo. Aguarde alguns minutos antes de tentar novamente.";
  if (code === "over_email_send_rate_limit" || msg.includes("email rate limit")) return "O envio de e-mails atingiu o limite temporário. Aguarde alguns minutos e tente novamente.";
  if (msg.includes("expired") || msg.includes("token has expired")) return "Esse link expirou. Solicite um novo link e tente novamente.";
  if (msg.includes("network") || msg.includes("failed to fetch") || msg.includes("fetch")) return "Não foi possível conectar ao serviço. Confira sua internet e tente novamente.";
  if (msg.includes("captcha") || code.includes("captcha")) return "A verificação de segurança não foi concluída. Atualize a página e tente novamente.";
  if (msg.includes("provider is not enabled") || msg.includes("unsupported provider") || code === "email_provider_disabled") return "O cadastro por e-mail está temporariamente indisponível. Avise a equipe da escola.";
  if (msg.includes("signups are disabled") || msg.includes("signup is disabled") || msg.includes("email signups are disabled") || msg.includes("sign-up is disabled") || msg.includes("user signup is disabled")) return "O cadastro de novos alunos está desativado no momento. Fale com a equipe da escola.";
  if (msg.includes("database error saving new user") || msg.includes("error saving new user") || code === "unexpected_failure") return "O serviço encontrou um erro ao criar o perfil do aluno. Tente novamente em alguns minutos; se persistir, avise a equipe da escola.";
  if (msg.includes("redirect") && (msg.includes("not allowed") || msg.includes("invalid") || msg.includes("not permitted"))) return "O endereço de retorno do cadastro não está autorizado. Avise a equipe da escola.";
  if (msg.includes("user banned") || code === "user_banned") return "Não foi possível concluir o cadastro desta conta. Entre em contato com a equipe da escola.";
  return "O cadastro não foi concluído por um erro no serviço. Tente novamente em alguns minutos. Se persistir, avise a equipe da escola.";
}

export function validarEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Digite seu e-mail.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return "Confira se o e-mail foi digitado corretamente.";
  return null;
}

const SENHAS_FRACAS = new Set([
  "123456", "1234567", "12345678", "123456789", "12345", "1234",
  "senha", "senha123", "jesus", "jesus123", "deus", "deus123",
  "qwerty", "abc123", "111111", "000000", "654321", "123123",
]);

export function validarSenhaForte(senha: string): string | null {
  if (senha.length < 6) return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis). Use pelo menos 6 caracteres.";
  const normalizada = senha.trim().toLowerCase();
  if (SENHAS_FRACAS.has(normalizada)) return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis).";
  if (/^(.)\1+$/.test(senha) || /^(012|123|234|345|456|567|678|789|987|876|765|654|543|432|321|210)+$/.test(senha)) return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis).";
  return null;
}
