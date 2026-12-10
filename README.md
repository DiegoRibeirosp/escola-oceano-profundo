# Escola Oceano Profundo

Quero criar um app de estudo bíblico onde eu coloco Meus vídeos no YouTube e as pessoas ver sem Ser direcionada para YouTube , quero também Que tenha interface igual Netflix, nome do

App Escola oceano profundo de Deus . Quero que tenha login para admin e aluno . A pessoa pode fazer anotações e exportar em PDF , quero que tenha recompensa para quem assiste toda aula

Também quero incluir:
- Séries e módulos: as aulas agrupadas em "temporadas" (ex: "Gênesis", "Vida de Oração"), com "Continuar assistindo" no topo, igual à Netflix.
- Medalhas e certificado: medalhas por série concluída, sequência de dias estudando e um certificado em PDF ao terminar um módulo.
- Anotação com minuto do vídeo: cada anotação salva o minuto da aula, e ao clicar o vídeo volta naquele ponto. O PDF exportado pode incluir o versículo estudado.

quero que tenha cores azuis , deixe bem animado app

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/490e502c-e788-4d05-90d1-5e32915756ce).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Antes de publicar (checklist)

- [ ] Definir o domínio final e trocar `SEU-DOMINIO-FINAL` em `src/routes/index.tsx` e em `public/sitemap.xml`.
- [ ] Configurar as variáveis de ambiente na hospedagem: `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (navegador) e `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (somente servidor). Nunca commitar o arquivo `.env`.
- [ ] Confirmar no Supabase: tabelas e políticas RLS criadas, buckets `lesson-videos` e `study-covers`, e ao menos um usuário com papel `admin` na tabela `user_roles`.
- [ ] Publicar ao menos uma série com aulas reais no Supabase (o catálogo vazio mostra "Novas séries em breve").
- [ ] Preencher os contatos reais da escola (e-mail, WhatsApp, Instagram, YouTube) no rodapé de `src/routes/index.tsx` e nas páginas de Política de Privacidade e Termos de Uso.
- [ ] Mergear o PR de PWA (ícones PNG 192/512 e `apple-touch-icon.png` precisam existir em `public/`) e rodar `npm run build` antes de mergear.
- [ ] Testar no celular: login, assistir uma aula até o fim, anotação com minuto, PDF, certificado e instalação na tela inicial.

> Publicação: este projeto é um app TanStack Start com servidor (Nitro, alvo Cloudflare por padrão). Publique pelo Lovable ou no Cloudflare Workers — não é um site estático, então um deploy estático simples (ex.: Netlify Drop) não serve.
