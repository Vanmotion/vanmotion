"use client";

import { useEffect, useRef } from "react";
import styles from "./GlobalMusicPlayer.module.css";

export type YouTubePlayerHandle = {
  destroy?: () => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  stopVideo?: () => void;
  mute?: () => void;
  getCurrentTime?: () => number;
  getPlayerState?: () => number;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  getPlaybackRate?: () => number;
  setPlaybackRate?: (rate: number) => void;
  getAvailablePlaybackRates?: () => number[];
  getIframe?: () => HTMLIFrameElement;
};

// VANMOTION: una sola fuente sonora; el monitor sigue su posición.
// Los dos iframes son de YouTube: no se puede copiar su imagen al canvas.
type MonitorSync = {
  videoId: string;
  seconds: number;
  playing: boolean;
  sentAt: number;
};

const MONITOR_SYNC_EVENT = "vanmotion:youtube-monitor-sync";

function publishYouTubeSync(player: YouTubePlayerHandle | null, videoId: string) {
  if (!player) return;
  try {
    const seconds = player.getCurrentTime?.();
    const state = player.getPlayerState?.();
    if (typeof seconds !== "number" || !Number.isFinite(seconds) || typeof state !== "number") return;
    window.dispatchEvent(new CustomEvent<MonitorSync>(MONITOR_SYNC_EVENT, {
      detail: { videoId, seconds, playing: state === 1, sentAt: performance.now() },
    }));
  } catch {
    // YouTube puede no estar listo durante un cambio de canción.
  }
}

type YouTubePlayerInstance = YouTubePlayerHandle;
type YouTubeStateChangeEvent = { data: number };
type YouTubeReadyEvent = { target: YouTubePlayerInstance };
type YouTubeErrorEvent = { data: number };
type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      host?: string;
      playerVars: Record<string, number | string>;
      events: {
        onReady: (event: YouTubeReadyEvent) => void;
        onStateChange: (event: YouTubeStateChangeEvent) => void;
        onError: (event: YouTubeErrorEvent) => void;
        onAutoplayBlocked: () => void;
      };
    },
  ) => YouTubePlayerInstance;
};
type YouTubeWindow = Window & typeof globalThis & {
  YT?: YouTubeApi;
  onYouTubeIframeAPIReady?: () => void;
};

let youtubeApiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeIframeApi(): Promise<YouTubeApi> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("YouTube requires a browser."));
  }
  const youtubeWindow = window as YouTubeWindow;
  if (youtubeWindow.YT?.Player) return Promise.resolve(youtubeWindow.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const previousReady = youtubeWindow.onYouTubeIframeAPIReady;
    let settled = false;
    let created = false;
    let script = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const finish = (api?: YouTubeApi, error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      script?.removeEventListener("error", fail);
      if (youtubeWindow.onYouTubeIframeAPIReady === ready) {
        youtubeWindow.onYouTubeIframeAPIReady = previousReady;
      }
      if (api) resolve(api);
      else {
        if (created) script?.remove();
        reject(error ?? new Error("YouTube API unavailable."));
      }
    };
    const fail = () => finish(undefined, new Error("YouTube API could not load."));
    const ready = () => {
      try { previousReady?.(); } finally { finish(youtubeWindow.YT); }
    };
    youtubeWindow.onYouTubeIframeAPIReady = ready;
    const timer = setTimeout(fail, 15000);
    if (!script) {
      created = true;
      script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("error", fail, { once: true });
  }).catch((error: unknown) => {
    youtubeApiPromise = null;
    throw error;
  });
  return youtubeApiPromise;
}

type YouTubeRecommendationPlayerProps = {
  videoId: string;
  title: string;
  playing: boolean;
  onPlaying: () => void;
  onPaused: () => void;
  onEnded: () => void;
  onError: (message: string) => void;
  onReady?: () => void;
  playerRef?: { current: YouTubePlayerHandle | null };
  muted?: boolean;
  controls?: boolean;
  className?: string;
  syncRole?: "source" | "projection";
};

export default function YouTubeRecommendationPlayer({
  videoId,
  title,
  playing,
  onPlaying,
  onPaused,
  onEnded,
  onError,
  onReady,
  playerRef: externalPlayerRef,
  muted = false,
  controls = true,
  className,
  syncRole,
}: YouTubeRecommendationPlayerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const playerReadyRef = useRef(false);
  const lastProjectionSeekRef = useRef(0);
  const safariPlayingSinceRef = useRef(0);
  const safariInitialAlignedRef = useRef(false);
  const playingRef = useRef(playing);
  const callbacksRef = useRef({
    onPlaying,
    onPaused,
    onEnded,
    onError,
    onReady,
  });
  useEffect(() => {
    playingRef.current = playing;
    callbacksRef.current = {
      onPlaying,
      onPaused,
      onEnded,
      onError,
      onReady,
    };
  });

  useEffect(() => {
    let cancelled = false;
    let instance: YouTubePlayerInstance | null = null;
    const host = hostRef.current;
    if (!host) return;

    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      callbacksRef.current.onError("Invalid YouTube video ID.");
      return;
    }

    void loadYouTubeIframeApi().then((api) => {
      if (cancelled || !host.isConnected) return;
      const mount = document.createElement("div");
      host.appendChild(mount);
      instance = new api.Player(mount, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 0,
          controls: controls ? 1 : 0,
          fs: syncRole === "source" ? 0 : 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            playerRef.current = event.target;
            playerReadyRef.current = true;
            if (syncRole === "source") publishYouTubeSync(event.target, videoId);
            if (externalPlayerRef) externalPlayerRef.current = event.target;
            if (muted) event.target.mute?.();
            callbacksRef.current.onReady?.();
            if (playingRef.current && syncRole !== "projection") event.target.playVideo?.();

            // Safari: reactivar la proyección silenciada al reconstruirla.
            const safari =
              /Safari/i.test(navigator.userAgent) &&
              !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(
                navigator.userAgent
              );

            if (
              safari &&
              syncRole === "projection" &&
              muted &&
              playingRef.current
            ) {
              event.target.playVideo?.();
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            if (syncRole === "source") publishYouTubeSync(playerRef.current, videoId);
            if (event.data === 1) {
              // Do not reveal a remounted projection merely because it
              // started playing; first align it with the source position.
              if (
                syncRole !== "projection" ||
                safariInitialAlignedRef.current
              ) {
                callbacksRef.current.onPlaying();
              }
            } else if (event.data === 2) {
              callbacksRef.current.onPaused();
            }
            else if (event.data === 0) callbacksRef.current.onEnded();
          },
          onError: (event) => {
            if (cancelled) return;
            const unavailable = [100, 101, 150].includes(event.data);
            callbacksRef.current.onError(unavailable
              ? "This video is unavailable or cannot be embedded."
              : "YouTube could not play this video.");
          },
          onAutoplayBlocked: () => {
            if (!cancelled) callbacksRef.current.onError(
              "Press play to allow video playback.",
            );
          },
        },
      });
      playerRef.current = instance;
      if (externalPlayerRef) externalPlayerRef.current = instance;
    }).catch(() => {
      if (!cancelled) callbacksRef.current.onError(
        "YouTube could not load. Check your connection and try again.",
      );
    });

    return () => {
      cancelled = true;
      playerReadyRef.current = false;
      if (externalPlayerRef && externalPlayerRef.current === instance) {
        externalPlayerRef.current = null;
      }
      if (playerRef.current === instance) playerRef.current = null;
      instance?.destroy?.();
      // React owns the host; YouTube owns its children.
      host.replaceChildren();
    };
  }, [videoId, externalPlayerRef, muted, controls, syncRole]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || syncRole === "projection") return;
    if (playing) player.playVideo?.();
    else player.pauseVideo?.();
  }, [playing, syncRole]);


  useEffect(() => {
    if (syncRole !== "source") return;
    const onEmbeddedPlay = () => playerRef.current?.pauseVideo?.();
    window.addEventListener("vanmotion:embedded-video-play", onEmbeddedPlay);
    return () => window.removeEventListener("vanmotion:embedded-video-play", onEmbeddedPlay);
  }, [syncRole]);

  // Fuente: anuncia estado y tiempo incluso después de saltar dentro del vídeo.
  useEffect(() => {
    if (syncRole !== "source") return;
    const tick = () => {
      if (playerReadyRef.current) publishYouTubeSync(playerRef.current, videoId);
    };
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [syncRole, videoId]);

  // Safari may suspend the persistent but visually hidden projection.
  // On return, keep the SAME iframe and hide its frames until source-aligned.
  useEffect(() => {
    if (syncRole !== "projection") return;
    const realign = () => {
      safariInitialAlignedRef.current = false;
      safariPlayingSinceRef.current = 0;
      lastProjectionSeekRef.current = 0;
      const player = playerRef.current;
      if (playerReadyRef.current && player) {
        player.mute?.();
        if (playingRef.current) player.playVideo?.();
      }
    };
    window.addEventListener("vanmotion:music-projection-return", realign);
    return () => window.removeEventListener(
      "vanmotion:music-projection-return", realign,
    );
  }, [syncRole]);

  // Proyección: siempre silenciada; sigue al flotante y corrige el desfase.
  useEffect(() => {
    if (syncRole !== "projection") return;
    const follow = (event: Event) => {
      const sync = (event as CustomEvent<MonitorSync>).detail;
      if (!sync || sync.videoId !== videoId || !playerReadyRef.current) return;
      if (!Number.isFinite(sync.seconds) || !Number.isFinite(sync.sentAt)) return;
      if (performance.now() - sync.sentAt > 1800) return;
      const player = playerRef.current;
      if (!player) return;
      try {
        const state = player.getPlayerState?.();
        const actual = player.getCurrentTime?.();
        // VM V2: do not interrupt buffering with a new seek. A paused
        // master still reaches the normal pause branch below.
        if (sync.playing && state === 3) return;
        const target = Math.max(0, sync.seconds + (sync.playing
          ? Math.max(0, (performance.now() - sync.sentAt) / 1000)
          : 0));
        // VANMOTION_MONITOR_SYNC_V7: synchronize seeks even while paused.
        // Applies to all engines, without changing existing playing-rate policy.
        if (!sync.playing) {
          safariInitialAlignedRef.current = false;
          safariPlayingSinceRef.current = 0;
          if (state === 1 || state === 3) player.pauseVideo?.();
          const rate = player.getPlaybackRate?.();
          if (typeof rate === "number" && rate !== 1) player.setPlaybackRate?.(1);
          const now = performance.now();
          // YouTube seekTo may start an unstarted player. Only seek a paused player.
          if (state === 2 && typeof actual === "number" && Number.isFinite(actual) &&
              Math.abs(target - actual) > 0.25 &&
              (lastProjectionSeekRef.current === 0 || now - lastProjectionSeekRef.current > 1000)) {
            lastProjectionSeekRef.current = now;
            player.seekTo?.(target, true);
          }
          return;
        }
        // Safari: permitir que YouTube estabilice la reproducción
        // antes de corregir el tiempo. Firefox conserva su ajuste.
        const safariProjection =
          /Safari/i.test(navigator.userAgent) &&
          !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(
            navigator.userAgent
          );

        // The existing Safari path already waits for first alignment.
        // Apply the same initial gate in Firefox/Chromium, where onPlaying
        // previously exposed a mirror still running from second zero.
        if (!safariProjection && !safariInitialAlignedRef.current) {
          const now = performance.now();
          if (!sync.playing) {
            safariPlayingSinceRef.current = 0;
            if (state === 1 || state === 3) player.pauseVideo?.();
            if (player.getPlaybackRate?.() !== 1) {
              player.setPlaybackRate?.(1);
            }
            return;
          }

          if (typeof actual === "number" && Number.isFinite(actual)) {
            const drift = target - actual;
            if (Math.abs(drift) > 0.45) {
              if (
                lastProjectionSeekRef.current === 0 ||
                now - lastProjectionSeekRef.current >= 1000
              ) {
                lastProjectionSeekRef.current = now;
                player.seekTo?.(target, true);
              }
            } else if (state === 1) {
              safariInitialAlignedRef.current = true;
              callbacksRef.current.onPlaying();
            }
          }
          if (state !== 1 && state !== 3) player.playVideo?.();
          return;
        }

        // Reset the gate whenever the source pauses; a subsequent seek or
        // resume must realign before its projected frames become visible.
        if (!safariProjection && !sync.playing) {
          safariInitialAlignedRef.current = false;
          safariPlayingSinceRef.current = 0;
          if (state === 1 || state === 3) player.pauseVideo?.();
          if (player.getPlaybackRate?.() !== 1) {
            player.setPlaybackRate?.(1);
          }
          return;
        }

        if (safariProjection) {
          const now = performance.now();

          if (!sync.playing) {
            safariInitialAlignedRef.current = false;
            safariPlayingSinceRef.current = 0;
            if (player.getPlaybackRate?.() !== 1) {
              player.setPlaybackRate?.(1);
            }
            if (state === 1 || state === 3) player.pauseVideo?.();
            return;
          }

          if (state !== 1) {
            safariPlayingSinceRef.current = 0;
            if (state !== 3) player.playVideo?.();
            return;
          }

          if (!safariInitialAlignedRef.current) {
            if (
              typeof actual !== "number" ||
              !Number.isFinite(actual)
            ) {
              return;
            }

            const initialDrift = target - actual;

            if (Math.abs(initialDrift) > 0.45) {
              if (
                lastProjectionSeekRef.current === 0 ||
                now - lastProjectionSeekRef.current > 1000
              ) {
                lastProjectionSeekRef.current = now;
                player.seekTo?.(target, true);
              }
              return;
            }

            safariInitialAlignedRef.current = true;
            safariPlayingSinceRef.current = now;
            callbacksRef.current.onPlaying();
            return;
          }

          if (safariPlayingSinceRef.current === 0) {
            // Recuperar inmediatamente un desfase grande tras navegar.
            // Los ajustes pequeños mantienen la estrategia suave.
            if (
              typeof actual === "number" &&
              Number.isFinite(actual) &&
              Math.abs(target - actual) > 1.25 &&
              (
                lastProjectionSeekRef.current === 0 ||
                now - lastProjectionSeekRef.current > 1500
              )
            ) {
              lastProjectionSeekRef.current = now;
              player.seekTo?.(target, true);
            }

            safariPlayingSinceRef.current = now;
            return;
          }

          const stableFor = now - safariPlayingSinceRef.current;
          const sinceSeek = now - lastProjectionSeekRef.current;

          if (
            stableFor >= 1600 &&
            typeof actual === "number" &&
            Number.isFinite(actual)
          ) {
            const drift = target - actual;
            const rates = player.getAvailablePlaybackRates?.() ?? [1];
            const reportedRate = player.getPlaybackRate?.();
            const currentRate =
              typeof reportedRate === "number" &&
              Number.isFinite(reportedRate) ? reportedRate : 1;

            const canSpeedUp = rates.includes(1.25);
            const canSlowDown = rates.includes(0.75);
            let nextRate = currentRate;

            if (drift > 0.5 && drift < 2.2 && canSpeedUp) {
              nextRate = 1.25;
            } else if (
              drift < -0.5 && drift > -1.5 && canSlowDown
            ) {
              nextRate = 0.75;
            } else if (
              Math.abs(drift) < 0.2 ||
              drift >= 2.2 || drift <= -1.5
            ) {
              nextRate = 1;
            }

            if (nextRate !== currentRate) {
              player.setPlaybackRate?.(nextRate);
            }

            const needsSeek =
              drift > (canSpeedUp ? 2.2 : 1.1) ||
              drift < (canSlowDown ? -1.5 : -1.1);

            if (
              needsSeek &&
              (lastProjectionSeekRef.current === 0 ||
                sinceSeek >= 6000)
            ) {
              lastProjectionSeekRef.current = now;
              player.seekTo?.(target, true);
            }
          }

          return;
        }

        // Espejo adaptativo: ajustar velocidad si YouTube lo permite.
        if (typeof actual === "number" && Number.isFinite(actual)) {
          const drift = target - actual;
          const difference = Math.abs(drift);
          const now = performance.now();
          const rates = player.getAvailablePlaybackRates?.() ?? [1];

          const smoothCorrection =
            sync.playing &&
            state === 1 &&
            difference > 0.25 &&
            difference < 1;

          const desiredRate = smoothCorrection
            ? drift > 0 && rates.includes(1.25)
              ? 1.25
              : drift < 0 && rates.includes(0.75)
                ? 0.75
                : 1
            : 1;

          const currentRate = player.getPlaybackRate?.();

          if (
            typeof currentRate === "number" &&
            Math.abs(currentRate - desiredRate) > 0.01
          ) {
            player.setPlaybackRate?.(desiredRate);
          }

          const tolerance = !sync.playing
            ? 0.2
            : desiredRate === 1 ? 0.55 : 1;

          const cooldown = difference > 2 ? 900 : 1700;

          const enoughTime =
            lastProjectionSeekRef.current === 0 ||
            now - lastProjectionSeekRef.current > cooldown;

          if (difference > tolerance && enoughTime) {
            lastProjectionSeekRef.current = now;
            player.seekTo?.(target, true);
          }
        }

        if (sync.playing) {
          if (state !== 1 && state !== 3) player.playVideo?.();
        } else if (state === 1 || state === 3) {
          player.pauseVideo?.();
        }
      } catch {
        // En Safari/Firefox el iframe puede tardar en admitir comandos.
      }
    };
    window.addEventListener(MONITOR_SYNC_EVENT, follow);
    return () => window.removeEventListener(MONITOR_SYNC_EVENT, follow);
  }, [syncRole, videoId]);

  return (
    <div
      ref={hostRef}
      className={`${styles.youtubeEmbed}${className ? ` ${className}` : ""}`}
      role="group"
      aria-label={title}
      data-youtube-video-id={videoId}
    />
  );
}
