"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Scenario } from "../lib/scenarios";
import { datasetClipUrl, findDatasetClip } from "../lib/scenario-media";
import { loopGif, readGif } from "../lib/local-gifs";
import Scene from "./scene";

type ClipExcerpt = { desde: number; segundos: number };

export function ClipPlayer({ id, title, fallback, repeat = false, excerpt }: {
  id: string; title: string; fallback?: ReactNode; repeat?: boolean; excerpt?: ClipExcerpt;
}) {
  const [failed, setFailed] = useState(false);

  function keepWithinExcerpt(video: HTMLVideoElement) {
    if (!excerpt || video.seeking || excerpt.desde >= video.duration) return;
    if (video.currentTime < excerpt.desde || video.currentTime >= excerpt.desde + excerpt.segundos) {
      video.currentTime = excerpt.desde;
    }
  }
  if (failed) return <>{fallback}<p role="status" className="media-message">El clip no está disponible en este equipo.</p></>;

  return <video
    className="scene-media scene-video"
    aria-label={title}
    src={datasetClipUrl(id)}
    controls={!repeat}
    autoPlay={repeat}
    loop={repeat}
    disablePictureInPicture={repeat}
    muted
    playsInline
    preload="metadata"
    onLoadedMetadata={event => keepWithinExcerpt(event.currentTarget)}
    onTimeUpdate={event => keepWithinExcerpt(event.currentTarget)}
    onError={() => setFailed(true)}
  />;
}

export function GifPlayer({ file, id, title, fallback, repeat = false }: {
  file?: File; id?: string; title: string; fallback?: ReactNode; repeat?: boolean;
}) {
  const [source, setSource] = useState<{ url: string | null }>();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let url: string | undefined;
    const gif = file ? Promise.resolve(file) : id ? readGif(id) : Promise.resolve(undefined);
    gif.then(async blob => repeat && blob ? await loopGif(blob) : blob).then(blob => {
      if (stopped) return;
      if (blob) url = URL.createObjectURL(blob);
      setSource({ url: url ?? null });
    }).catch(() => { if (!stopped) setSource({ url: null }); });
    return () => {
      stopped = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, id, repeat]);

  if (!source) return <>{fallback}</>;
  if (!source.url || failed) return <>{fallback}<p role="status" className="media-message">El GIF no está disponible en este navegador.</p></>;

  const image = <Image className="scene-media" unoptimized src={source.url} alt={title}
    width={640} height={360} onError={() => setFailed(true)}/>;
  if (repeat) return image;

  return <div className="gif-player">
    {playing ? image : fallback}
    <button type="button" className="button secondary" onClick={() => setPlaying(value => !value)}>
      {playing ? "Detener GIF" : "Ver GIF"}
    </button>
  </div>;
}

function CatalogGif({ scenario, id, excerpt, fallback }: {
  scenario: Scenario; id: string; excerpt: ClipExcerpt; fallback: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <ClipPlayer id={id} title={scenario.story} fallback={fallback} excerpt={excerpt} repeat/>;
  return <Image className="scene-media scene-video" src={datasetClipUrl(id, "gif")} alt={scenario.story}
    width={320} height={180} unoptimized onError={() => setFailed(true)}/>;
}

export default function ScenarioVisual({ scenario, paused = false, repeat = false, reducedMotion = false }: {
  scenario: Scenario; paused?: boolean; repeat?: boolean; reducedMotion?: boolean;
}) {
  const fallback = <Scene variant={scenario.scene} title={scenario.story} large/>;
  const media = scenario.media;
  if (!media) return fallback;
  if (paused || (repeat && reducedMotion)) return <ScenarioThumbnail key={media.id} scenario={scenario} large/>;
  if (media.kind === "gif") return <GifPlayer key={media.id} id={media.id} title={scenario.story} fallback={fallback} repeat={repeat}/>;

  const clip = findDatasetClip(media.id, scenario.emotion, scenario.context);
  if (!clip) return fallback;
  if (clip.gif) return <CatalogGif key={clip.id} scenario={scenario} id={clip.id} excerpt={clip.gif} fallback={fallback}/>;
  return <ClipPlayer key={clip.id} id={clip.id} title={scenario.story} fallback={fallback}
    repeat={repeat}/>;
}

export function ScenarioThumbnail({ scenario, large = false }: { scenario: Scenario; large?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hasFrame, setHasFrame] = useState(false);
  const media = scenario.media;
  const clip = media?.kind === "clip" ? findDatasetClip(media.id, scenario.emotion, scenario.context) : undefined;
  const clipId = clip?.id;
  const hasPoster = Boolean(clip?.gif);
  const frameTime = clip?.gif?.desde ?? 0;
  const gifId = media?.kind === "gif" ? media.id : undefined;

  useEffect(() => {
    const target = canvas.current;
    const container = target?.parentElement;
    if (!target || !container || (!clipId && !gifId)) return;

    let active = true;
    const controller = new AbortController();
    let releaseVideo: (() => void) | undefined;

    function paint(frame: CanvasImageSource, width: number, height: number) {
      if (!active || !target || !width || !height) return;
      const context = target.getContext("2d");
      if (!context) return;
      const scale = Math.max(target.width / width, target.height / height);
      const scaledWidth = width * scale;
      const scaledHeight = height * scale;
      context.drawImage(frame, (target.width - scaledWidth) / 2, (target.height - scaledHeight) / 2, scaledWidth, scaledHeight);
      setHasFrame(true);
    }

    async function paintImage(blob?: Blob) {
      if (!blob || !active) return;
      const bitmap = await createImageBitmap(blob);
      try {
        paint(bitmap, bitmap.width, bitmap.height);
      } finally {
        bitmap.close();
      }
    }

    async function loadFrame() {
      if (gifId) {
        await readGif(gifId).then(paintImage).catch(() => {});
      } else if (clipId) {
        if (hasPoster) {
          try {
            const poster = await fetch(datasetClipUrl(clipId, "jpg"), { signal: controller.signal });
            if (poster.ok) {
              await paintImage(await poster.blob());
              return;
            }
          } catch {
            // Fall back to the source clip if the still is unavailable.
          }
        }
        if (!active) return;
        const video = document.createElement("video");
        video.preload = "auto";
        video.muted = true;
        video.playsInline = true;
        releaseVideo = () => {
          video.onloadeddata = null;
          video.onseeked = null;
          video.onerror = null;
          video.removeAttribute("src");
          video.load();
        };
        const capture = () => {
          try {
            paint(video, video.videoWidth, video.videoHeight);
          } finally {
            releaseVideo?.();
          }
        };
        video.onloadeddata = () => {
          if (frameTime > 0 && frameTime < video.duration) {
            video.onseeked = capture;
            video.currentTime = frameTime;
            return;
          }
          capture();
        };
        video.onerror = releaseVideo;
        video.src = datasetClipUrl(clipId);
      }
    }

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void loadFrame();
    });
    observer.observe(container);

    return () => {
      active = false;
      controller.abort();
      observer.disconnect();
      releaseVideo?.();
    };
  }, [clipId, gifId, hasPoster, frameTime]);

  return <span className={large ? "session-thumbnail scene-media" : "session-thumbnail"} aria-hidden="true">
    {!hasFrame && <Scene variant={scenario.scene} title={scenario.title}/>}
    <canvas ref={canvas} width={large ? 320 : 160} height={large ? 180 : 90} hidden={!hasFrame}/>
  </span>;
}
