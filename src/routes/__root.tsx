import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Waves, Award, ShieldCheck, LogOut, Flame, Sparkles, User, Headphones, BookOpen, Video, Menu, X, House, CircleUserRound, Download, Check } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Você pode tentar atualizar a página ou voltar para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Escola Oceano Profundo de Deus" },
      {
        name: "description",
        content: "Estudo bíblico em vídeo com séries, anotações com minuto da aula, medalhas e certificados.",
      },
      { property: "og:title", content: "Escola Oceano Profundo de Deus" },
      {
        property: "og:description",
        content: "Estudo bíblico em vídeo com séries, anotações com minuto da aula, medalhas e certificados.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og-escola.svg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0A1B33" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Oceano Profundo" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/logo-escola.svg", type: "image/svg+xml" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/icon-512.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function SitePresenceTracker() {
  const { user } = useAuth();
  const routerState = useRouterState();
  useEffect(() => {
    let active = true;
    let visitId: string | null = null;
    let visitorId = "";
    try {
      visitorId = window.localStorage.getItem("ocean-visitor-id") || crypto.randomUUID();
      window.localStorage.setItem("ocean-visitor-id", visitorId);
    } catch {
      visitorId = crypto.randomUUID();
    }
    const path = routerState.location.pathname;
    const register = async () => {
      if (!active) return;
      if (!visitId) {
        const { data } = await supabase.from("site_visits").insert({
          visitor_id: visitorId, user_id: user?.id ?? null, path, visited_at: new Date().toISOString(), last_seen: new Date().toISOString(),
        }).select("id").single();
        if (data) visitId = data.id;
      } else {
        await supabase.from("site_visits").update({
          user_id: user?.id ?? null, path, last_seen: new Date().toISOString(),
        }).eq("id", visitId);
      }
    };
    void register();
    const timer = window.setInterval(() => void register(), 45000);
    return () => { active = false; window.clearInterval(timer); };
  }, [routerState.location.pathname, user?.id]);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="ocean-app-shell min-h-screen text-foreground flex flex-col">
          <div className="ocean-global-bg" aria-hidden="true">
            <div className="ocean-global-bubbles">
              {Array.from({ length: 12 }, (_, index) => (
                <i
                  key={index}
                  style={{
                    "--bubble-index": index,
                    "--bubble-size": `${4 + (index % 4) * 2}px`,
                    "--bubble-duration": `${17 + (index * 7) % 12}s`,
                    "--bubble-delay": `${-((index * 3) % 16)}s`,
                    "--bubble-sway": index % 2 === 0 ? "14px" : "-16px",
                  } as React.CSSProperties}
                />
              ))}
            </div>
          </div>
          <TopNav />
          <main className="flex-1 pb-20 md:pb-0">
            <AppAccessGate />
          </main>
          <AppExperience />
        </div>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AppAccessGate() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isPublicPage = ["/", "/auth", "/reset-password", "/politica-de-privacidade", "/termos-de-uso"].includes(pathname);

  useEffect(() => {
    if (!loading && !user && !isPublicPage) {
      void router.navigate({ to: "/auth", search: { mode: undefined }, replace: true });
    }
  }, [loading, user, isPublicPage, router]);

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-muted-foreground">Verificando acesso...</div>;
  }
  if (isPublicPage || user) return <div key={pathname} className="app-page-transition"><Outlet /></div>;
  return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-muted-foreground">Redirecionando para o login...</div>;
}

function AppExperience() {
  const { user } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [showSplash, setShowSplash] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<((() => Promise<void>) & { userChoice?: Promise<{ outcome: string }> }) | null>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem("oceano-splash-seen")) {
        sessionStorage.setItem("oceano-splash-seen", "1");
        setShowSplash(true);
        const timer = window.setTimeout(() => setShowSplash(false), 1500);
        return () => window.clearTimeout(timer);
      }
    } catch { /* storage can be disabled; app still opens normally */ }
    return undefined;
  }, []);

  useEffect(() => {
    // Service worker só em produção: em dev ele serviria cache velho e
    // atrapalharia o teste das mudanças.
    if (import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const onInstall = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
      setInstallPrompt(() => Object.assign(() => promptEvent.prompt(), { userChoice: promptEvent.userChoice }));
      setShowInstall(true);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    let dismissed = false;
    try { dismissed = sessionStorage.getItem("oceano-install-dismissed") === "1"; } catch { /* storage unavailable */ }
    if (!dismissed && /Android|iPhone|iPad/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches) {
      window.setTimeout(() => setShowInstall(true), 2500);
    }
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);

  const isAppScreen = user && pathname !== "/auth" && pathname !== "/reset-password";
  const dismissInstall = () => {
    setShowInstall(false);
    try { sessionStorage.setItem("oceano-install-dismissed", "1"); } catch { /* ignore */ }
  };

  return <>
    {isAppScreen && <nav className="mobile-bottom-nav md:hidden" aria-label="Navegação do app">
      <span className="mobile-nav-indicator" aria-hidden="true" />
      <Link to="/" className={pathname === "/" ? "mobile-nav-item active" : "mobile-nav-item"} aria-current={pathname === "/" ? "page" : undefined}><House /><span>Início</span></Link>
      <a href="/#podcasts" className="mobile-nav-item"><Headphones /><span>Podcasts</span></a>
      <Link to="/conquistas" className={pathname === "/conquistas" ? "mobile-nav-item active" : "mobile-nav-item"} aria-current={pathname === "/conquistas" ? "page" : undefined}><Award /><span>Conquistas</span></Link>
      <Link to="/perfil" className={pathname === "/perfil" ? "mobile-nav-item active" : "mobile-nav-item"} aria-current={pathname === "/perfil" ? "page" : undefined}><CircleUserRound /><span>Perfil</span></Link>
    </nav>}
    {showInstall && <div className="install-app-banner" role="status">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-gold-reward"><Download className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1"><strong className="block text-sm text-foreground">Instalar app na tela inicial</strong><span className="text-xs text-muted-foreground">{installPrompt ? "Acesse seus estudos com mais facilidade." : "No menu do navegador, escolha Adicionar à tela inicial."}</span></span>
      {installPrompt && <button type="button" onClick={async () => { await installPrompt(); dismissInstall(); }} className="rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Instalar</button>}
      <button type="button" onClick={dismissInstall} className="rounded-full p-2 text-muted-foreground" aria-label="Fechar aviso"><X className="h-4 w-4" /></button>
    </div>}
    {showSplash && <div className="ocean-splash" aria-label="Escola Oceano Profundo de Deus" role="status">
      <div className="splash-bubbles" aria-hidden="true">{[0,1,2,3,4,5,6,7].map((n) => <i key={n} style={{ "--bubble-index": n } as React.CSSProperties} />)}</div>
      <img src="/logo-escola.svg" alt="" className="splash-logo" />
      <p className="mt-5 font-display text-lg font-semibold text-foreground">Escola Oceano Profundo</p>
      <span className="mt-1 text-[10px] uppercase tracking-[0.28em] text-gold-reward">de Deus</span>
    </div>}
  </>;
}

function TopNav() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-ocean-deep/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
        <Link to="/" onClick={() => setMobileMenuOpen(false)} className="group flex min-w-0 shrink-0 items-center gap-2.5">
          <span className="brand-mark flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl p-0 sm:h-14 sm:w-14">
            <img src="/logo-escola.svg" alt="" className="h-full w-full rounded-xl object-cover" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-sm font-bold tracking-tight text-foreground sm:text-base">Escola Oceano Profundo</span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-ocean-glow sm:text-[11px]">de Deus</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 sm:gap-2 md:flex" aria-label="Navegação principal">
          <Link to="/" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground [&.active]:bg-primary/15 [&.active]:text-ocean-glow">Catálogo</Link>
          <Link to="/kids" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-pink-400 hover:bg-secondary/70">🌈<span>Kids</span></Link>
          <a href="/#ao-vivo" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"><Video className="h-4 w-4 text-red-400" /><span>Ao Vivo</span></a>
          <a href="/#podcasts" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"><Headphones className="h-4 w-4" /><span>Podcasts</span></a>
          <a href="/#pregacoes" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"><BookOpen className="h-4 w-4" /><span>Pregações</span></a>
          <Link to="/conquistas" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground [&.active]:bg-primary/15 [&.active]:text-ocean-glow"><Award className="h-4 w-4" /><span>Conquistas</span></Link>
          {isAdmin && <Link to="/admin" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground [&.active]:bg-primary/15 [&.active]:text-ocean-glow"><ShieldCheck className="h-4 w-4" /><span>Admin</span></Link>}
        </nav>

        <div className="hidden items-center gap-2 sm:gap-3 md:flex">
          {user && profile ? (
            <>
              <div className="hidden items-center gap-3 rounded-full bg-secondary/70 px-3 py-1 text-xs font-medium ring-1 ring-border lg:flex">
                <span className="flex items-center gap-1 text-gold-reward" title="Sequência de dias"><Flame className="h-3.5 w-3.5 animate-pulse" />{profile.current_streak}d</span>
                <span className="flex items-center gap-1.5 text-ocean-glow" title={"Nível " + (Math.floor(profile.total_xp / 100) + 1) + " · " + (profile.total_xp % 100) + "% para o próximo nível"}><Sparkles className="h-3.5 w-3.5" /><span>{profile.total_xp} XP</span><span className="h-1.5 w-10 overflow-hidden rounded-full bg-ocean-deep/80"><span className="xp-progress-fill block h-full rounded-full bg-gradient-to-r from-ocean-glow to-gold-reward" style={{ "--progress": String((profile.total_xp % 100) / 100) } as React.CSSProperties} /></span></span>
              </div>
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground xl:flex"><User className="h-3.5 w-3.5" />{profile.full_name || user.email}</span>
              <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5 text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" /><span>Sair</span></Button>
            </>
          ) : <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90"><Link to="/auth" search={{ mode: undefined }}>Entrar</Link></Button>}
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card/70 text-foreground transition hover:border-ocean-glow/50 hover:bg-secondary md:hidden"
          aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav className="space-y-1 border-t border-border/60 bg-background/95 px-3 py-3 shadow-xl md:hidden" aria-label="Menu móvel">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-secondary"><Waves className="h-4 w-4 text-ocean-glow" />Catálogo</Link>
          <Link to="/kids" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-pink-400 hover:bg-secondary">🌈 Sala Kids</Link>
          <a href="/#ao-vivo" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-secondary"><Video className="h-4 w-4 text-red-400" />Ao Vivo</a>
          <a href="/#podcasts" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-secondary"><Headphones className="h-4 w-4 text-ocean-glow" />Podcasts</a>
          <a href="/#pregacoes" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-secondary"><BookOpen className="h-4 w-4 text-gold-reward" />Pregações</a>
          <Link to="/conquistas" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-secondary"><Award className="h-4 w-4 text-gold-reward" />Conquistas</Link>
          {isAdmin && <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-secondary"><ShieldCheck className="h-4 w-4 text-ocean-glow" />Administração</Link>}
          {user && profile && <div className="flex items-center justify-between border-t border-border/60 px-3 pt-3 text-xs text-muted-foreground"><span className="truncate">{profile.full_name || user.email}</span><span className="flex shrink-0 items-center gap-2 text-ocean-glow"><span>{profile.total_xp} XP</span><span className="h-1.5 w-12 overflow-hidden rounded-full bg-ocean-deep/80"><span className="xp-progress-fill block h-full rounded-full bg-gradient-to-r from-ocean-glow to-gold-reward" style={{ "--progress": String((profile.total_xp % 100) / 100) } as React.CSSProperties} /></span></span></div>}
          {user ? <Button variant="ghost" onClick={() => { setMobileMenuOpen(false); void signOut(); }} className="mt-1 min-h-11 w-full justify-start gap-3 px-3 text-muted-foreground"><LogOut className="h-4 w-4" />Sair</Button> : <Button asChild className="mt-2 min-h-11 w-full"><Link to="/auth" search={{ mode: undefined }} onClick={() => setMobileMenuOpen(false)}>Entrar na sua conta</Link></Button>}
        </nav>
      )}
    </header>
  );
}
