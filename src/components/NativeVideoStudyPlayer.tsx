import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import type { YouTubePlayerHandle } from "@/components/YouTubeStudyPlayer";

interface NativeVideoStudyPlayerProps {
  src: string;
  title: string;
  initialSeconds?: number;
  playbackRate?: number;
  onTimeUpdate?: (current: number, duration: number) => void;
  onPause?: () => void;
  onEnded?: () => void;
}

export const NativeVideoStudyPlayer = forwardRef<YouTubePlayerHandle, NativeVideoStudyPlayerProps>(
  function NativeVideoStudyPlayer({ src, title, initialSeconds = 0, playbackRate = 1, onTimeUpdate, onPause, onEnded }, ref) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const onTimeUpdateRef = useRef(onTimeUpdate);
    const onPauseRef = useRef(onPause);
    const onEndedRef = useRef(onEnded);
    const [videoError, setVideoError] = useState(false);
    onTimeUpdateRef.current = onTimeUpdate;
    onPauseRef.current = onPause;
    onEndedRef.current = onEnded;

    useImperativeHandle(ref, () => ({
      seekTo(seconds: number) {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = seconds;
        void video.play().catch(() => undefined);
      },
      getCurrentTime() {
        return videoRef.current?.currentTime ?? 0;
      },
      getDuration() {
        return videoRef.current?.duration ?? 0;
      },
    }));

    useEffect(() => setVideoError(false), [src]);
    useEffect(() => {
      if (videoRef.current) videoRef.current.playbackRate = playbackRate;
    }, [playbackRate]);

    function reportTime() {
      const video = videoRef.current;
      if (!video) return;
      onTimeUpdateRef.current?.(video.currentTime, Number.isFinite(video.duration) ? video.duration : 0);
    }

    return (
      <div className="relative mx-auto aspect-video w-[82vw] max-w-[42rem] overflow-hidden rounded-2xl border border-border bg-ocean-deep shadow-2xl shadow-primary/15 sm:w-full">
        <video
          ref={videoRef}
          src={src}
          title={title}
          className="h-full w-full object-contain"
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={() => {
            const video = videoRef.current;
            if (!video) return;
            video.playbackRate = playbackRate;
            if (initialSeconds > 0) video.currentTime = Math.min(initialSeconds, Math.max(0, video.duration - 1));
            reportTime();
          }}
          onDurationChange={reportTime}
          onTimeUpdate={reportTime}
          onPause={() => onPauseRef.current?.()}
          onEnded={() => {
            reportTime();
            onEndedRef.current?.();
          }}
          onError={() => setVideoError(true)}
        />
        {videoError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ocean-deep/95 p-6 text-center">
            <CircleAlert className="h-8 w-8 text-ocean-glow" />
            <p className="max-w-sm text-sm text-foreground">Não foi possível abrir este vídeo. Tente novamente ou envie uma versão em MP4.</p>
          </div>
        )}
      </div>
    );
  },
);
