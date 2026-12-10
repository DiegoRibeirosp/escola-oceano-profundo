# Cadastro e login — o que configurar fora do código

Estas 3 melhorias já estão no código (branch `auth-melhorias`). Duas delas
dependem de configuração no painel do Supabase / Google Cloud — o código
sozinho não consegue ligar essas chaves.

## 1. Entrada imediata (sem esperar confirmação de e-mail)

No código, ao criar a conta o app já tenta entrar com a senha na mesma hora.
Mas isso só funciona se o projeto Supabase estiver com a confirmação de
e-mail desligada. Se ela estiver ligada, o Supabase bloqueia o login até o
aluno clicar no link — e o app mostra o aviso em pt-BR explicando isso.

Para liberar a entrada na hora, no painel do Supabase:

1. Abra o projeto no Supabase → **Authentication → Providers → Email**.
2. Desligue **"Confirm email"** (confirmar e-mail).
3. Salve.

Atenção: com a confirmação desligada, qualquer pessoa pode criar conta com
qualquer e-mail. É o preço da entrada imediata — foi o que o Diego pediu.

## 2. Botão "Entrar com Google"

O botão já está na tela de login e de cadastro (`src/routes/auth.tsx`) e usa
`supabase.auth.signInWithOAuth({ provider: "google" })`. Para funcionar:

### No Google Cloud Console

1. Crie (ou use) um projeto em https://console.cloud.google.com/
2. **APIs e serviços → Credenciais → Criar credencial → ID do cliente OAuth**.
3. Tipo de aplicativo: **Aplicativo da Web**.
4. Em **URIs de redirecionamento autorizados**, adicione a URL de callback do
   Supabase, que aparece no painel do Supabase em
   **Authentication → Providers → Google** (formato:
   `https://<seu-projeto>.supabase.co/auth/v1/callback`).
5. Anote o **Client ID** e o **Client Secret** gerados.

### No painel do Supabase

1. **Authentication → Providers → Google** → ligue o provedor.
2. Cole o **Client ID** e o **Client Secret** do Google Cloud.
3. Salve.

Nunca coloque o Client Secret (nem nenhuma chave) no código ou no repositório
— ele vai só no painel do Supabase.

## 3. Avisos em português claro

Não precisa de configuração externa. Os erros do Supabase (que vêm em inglês)
são traduzidos em `src/lib/auth-messages.ts`, e a senha é validada na hora
com a mensagem "Escolha uma senha mais forte (evite 123456 ou sequências
fáceis)". Vale nas telas de login, cadastro e redefinição de senha.

## Antes de publicar / mergear

- Rodar `npm run build` (e lint) e obter build verde.
- Testar no celular: criar conta com e-mail e senha (entrar na hora),
  entrar com Google, recuperar senha, e tentar uma senha fraca (123456) para
  ver o aviso em português.
