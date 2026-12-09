import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";

export interface YouTubePlayerHandle {
  seekTo: (seconds: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
}

interface YouTubeStudyPlayerProps {
  videoId: string;
  initialSeconds?: number;
  playbackRate?: number;
  onTimeUpdate?: (current: number, duration: number) => void;
  onPause?: () => void;
  onEnded?: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number }) => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: { ENDED: number; PLAYING: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  playVideo: () => void;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (!ytApiPromise) {
    ytApiPromise = new Promise<void>((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve();
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return ytApiPromise;
}

export const YouTubeStudyPlayer = forwardRef<YouTubePlayerHandle, YouTubeStudyPlayerProps>(
  function YouTubeStudyPlayer({ videoId, initialSeconds = 0, playbackRate = 1, onTimeUpdate, onPause, onEnded }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const onTimeUpdateRef = useRef(onTimeUpdate);
    const onPauseRef = useRef(onPause);
    const onEndedRef = useRef(onEnded);
    onTimeUpdateRef.current = onTimeUpdate;
    onPauseRef.current = onPause;
    onEndedRef.current = onEnded;
    const rateRef = useRef(playbackRate);
    rateRef.current = playbackRate;

    useEffect(() => {
      try {
        playerRef.current?.setPlaybackRate(playbackRate);
      } catch {
        // player not ready yet
      }
    }, [playbackRate]);

    useImperativeHandle(ref, () => ({
      seekTo(seconds: number) {
        playerRef.current?.seekTo(seconds, true);
        playerRef.current?.playVideo();
      },
      getCurrentTime() {
        return playerRef.current?.getCurrentTime() ?? 0;
      },
      getDuration() {
        return playerRef.current?.getDuration() ?? 0;
      },
    }));

    useEffect(() => {
      let cancelled = false;
      let interval: number | undefined;

      void loadYouTubeApi().then(() => {
        if (cancelled || !containerRef.current || !window.YT?.Player) return;
        const mountNode = document.createElement("div");
        containerRef.current.innerHTML = "";
        containerRef.current.appendChild(mountNode);

        playerRef.current = new window.YT.Player(mountNode, {
          videoId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            playsinline: 1,
            start: Math.floor(initialSeconds),
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (initialSeconds > 0) e.target.seekTo(Math.floor(initialSeconds), true);
              e.target.setPlaybackRate(rateRef.current);
              interval = window.setInterval(() => {
                const cur = playerRef.current?.getCurrentTime() ?? 0;
                const dur = playerRef.current?.getDuration() ?? 0;
                onTimeUpdateRef.current?.(cur, dur);
              }, 1000);
            },
            onStateChange: (e) => {
              if (e.data === 0) {
                onEndedRef.current?.();
              } else if (e.data === 2) {
                onPauseRef.current?.();
              }
            },
          },
        });
      });

      return () => {
        cancelled = true;
        if (interval) window.clearInterval(interval);
        try {
          playerRef.current?.destroy();
        } catch {
          // ignore destroy errors
        }
        playerRef.current = null;
      };
    }, [videoId, initialSeconds]);

    return (
      <div className="relative mx-auto aspect-video w-[82vw] max-w-[42rem] overflow-hidden rounded-2xl border border-border bg-ocean-deep shadow-2xl shadow-primary/15 sm:w-full">
        <div ref={containerRef} className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full" />
        {/* Top shield prevents accidental clicks on YouTube title/channel link that redirect outside the app */}
        <div
          className="pointer-events-auto absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-ocean-deep/70 to-transparent"
          title="Player integrado da Escola Oceano Profundo de Deus"
        />
      </div>
    );
  },
);