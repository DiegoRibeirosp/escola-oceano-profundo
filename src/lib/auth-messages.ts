// Mensagens de autenticação em português claro.
// Traduz os erros do Supabase Auth (que vêm em inglês) para pt-BR amigável,
// sem expor detalhes técnicos ao aluno.
export function traduzirErroAuth(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const msg = raw.toLowerCase();

  if (msg.includes("invalid login credentials") || msg.includes("invalid email or password")) {
    return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
  }
  if (msg.includes("email not confirmed") || msg.includes("email link is invalid") || msg.includes("confirmation")) {
    return "Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada (e a pasta de spam) ou fale com a equipe da escola.";
  }
  if (msg.includes("user already registered") || msg.includes("already registered") || msg.includes("user already exists")) {
    return "Esse e-mail já tem uma conta. Toque em “Já tem conta? Entrar agora” para entrar.";
  }
  if (msg.includes("password should be at least") || msg.includes("password is too short") || msg.includes("weak password")) {
    return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis). Use pelo menos 6 caracteres, de preferência com letras e números.";
  }
  if (msg.includes("invalid email") || msg.includes("unable to validate email") || msg.includes("email address")) {
    return "Confira se o e-mail foi digitado corretamente.";
  }
  if (msg.includes("too many requests") || msg.includes("rate limit")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }
  if (msg.includes("expired") || msg.includes("token has expired")) {
    return "Esse link expirou. Peça um novo link de recuperação e tente novamente.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch") || msg.includes("fetch")) {
    return "Não foi possível conectar. Confira sua internet e tente novamente.";
  }
  if (msg.includes("otp") || msg.includes("code")) {
    return "O código informado não é válido ou expirou. Peça um novo e tente novamente.";
  }
  if (msg.includes("provider is not enabled") || msg.includes("unsupported provider")) {
    return "O login com Google ainda não foi ativado pela escola. Use seu e-mail e senha por enquanto.";
  }
  if (
    msg.includes("signups are disabled") ||
    msg.includes("signup is disabled") ||
    msg.includes("email signups are disabled") ||
    msg.includes("sign-up is disabled") ||
    msg.includes("user signup is disabled")
  ) {
    return "O cadastro de novos alunos está desativado no momento. Fale com a equipe da escola.";
  }
  if (msg.includes("database error saving new user") || msg.includes("error saving new user")) {
    return "Não foi possível criar sua conta por um erro no cadastro (perfil do aluno). Tente novamente e, se continuar, fale com a equipe da escola.";
  }
  if (msg.includes("redirect") && (msg.includes("not allowed") || msg.includes("invalid") || msg.includes("not permitted"))) {
    return "Não foi possível concluir o cadastro por causa do endereço do site. Fale com a equipe da escola.";
  }
  return "Não foi possível concluir. Confira os dados e tente novamente.";
}

export function validarEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Digite seu e-mail.";
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(value)) {
    return "Confira se o e-mail foi digitado corretamente.";
  }
  return null;
}

const SENHAS_FRACAS = new Set([
  "123456", "1234567", "12345678", "123456789", "12345", "1234",
  "senha", "senha123", "jesus", "jesus123", "deus", "deus123",
  "qwerty", "abc123", "111111", "000000", "654321", "123123",
]);

export function validarSenhaForte(senha: string): string | null {
  if (senha.length < 6) {
    return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis). Use pelo menos 6 caracteres.";
  }
  const normalizada = senha.trim().toLowerCase();
  if (SENHAS_FRACAS.has(normalizada)) {
    return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis).";
  }
  if (/^(.)\\1+$/.test(senha) || /^(012|123|234|345|456|567|678|789|987|876|765|654|543|432|321|210)+$/.test(senha)) {
    return "Escolha uma senha mais forte (evite 123456 ou sequências fáceis).";
  }
  return null;
}
