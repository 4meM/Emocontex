"use client";

import type { Context, Emotion } from "../lib/scenarios";
import { datasetClips, datasetClipUrl, type ScenarioAttachment } from "../lib/scenario-media";
import { ClipPlayer, GifPlayer } from "./scenario-visual";

export default function ScenarioMediaPicker({
  emotion, context, available, media, file, choosing, onClip, onGif, onClear, onContext, onCause,
}: {
  emotion: Emotion;
  context: Context;
  available: string[];
  media?: ScenarioAttachment;
  file?: File;
  choosing: boolean;
  onClip: (id: string) => void;
  onGif: (file: File) => void;
  onClear: () => void;
  onContext: (context: Context) => void;
  onCause: (cause: string) => void;
}) {
  const byEmotion = datasetClips.filter(clip => clip.emocion === emotion);
  const clips = byEmotion.filter(clip => clip.contexto === context);
  const selected = media?.kind === "clip" ? clips.find(clip => clip.id === media.id) : undefined;
  const cause = selected?.causaPropuesta;
  const unavailable = clips.some(clip => !available.includes(clip.id));
  const matchingContexts = [...new Set(byEmotion.map(clip => clip.contexto))];
  const galleryLabel = `Clips de ${emotion} en ${context}`;

  return <fieldset className="clip-picker" disabled={choosing}>
    <legend>Clip del escenario</legend>
    {media?.kind === "clip" && !selected && <p className="media-message" role="status">
      El clip guardado ya no está disponible para este contexto y emoción. Puedes elegir otro.
    </p>}
    {clips.length > 0 ? <>
      <p className="clip-picker-label">{galleryLabel}</p>
      <div className="clip-options" role="group" aria-label={galleryLabel}>
        {clips.map(clip => {
          const installed = available.includes(clip.id);
          return <button key={clip.id} type="button" className="clip-option" disabled={!installed}
            aria-pressed={selected?.id === clip.id} onClick={() => onClip(clip.id)}>
            {installed && <video src={`${datasetClipUrl(clip.id)}#t=0.1`} aria-hidden="true" muted playsInline preload="metadata"/>}
            <strong>{clip.titulo}</strong>
            {!installed && <span>Por descargar</span>}
          </button>;
        })}
      </div>
    </> : <div className="clip-empty">
      <p className="media-message" role="status">Aún no hay clips de {emotion} en {context}.</p>
      {matchingContexts.map(item => <button key={item} type="button" className="button secondary" onClick={() => onContext(item)}>
        Ver clips en {item}
      </button>)}
    </div>}
    {unavailable && <p className="media-message">Para instalar los clips pendientes, ejecuta <code>bun run dataset:descargar</code> y recarga la página.</p>}
    {selected && <div className="clip-preview">
      {available.includes(selected.id) && <ClipPlayer key={selected.id} id={selected.id} title={selected.titulo}/>}
      {cause && <div className="clip-cause">
        <p><strong>Pista del clip</strong> · {cause}</p>
        <button type="button" className="text-button" onClick={() => onCause(cause)}>Usar esta causa en la historia</button>
      </div>}
      <a href={selected.fuente.url} target="_blank" rel="noreferrer">{selected.fuente.autor} · {selected.fuente.proveedor}</a>
      {selected.revision.observacion && <p className="media-message">{selected.revision.observacion}</p>}
    </div>}
    <label className="gif-input">
      Subir un GIF propio
      <input type="file" accept=".gif,image/gif" onChange={event => {
        const gif = event.currentTarget.files?.[0];
        if (gif) onGif(gif);
        event.currentTarget.value = "";
      }}/>
    </label>
    {file ? <div className="clip-preview"><p>{file.name}</p><GifPlayer key={file.name + file.lastModified} file={file} title="Vista previa de tu GIF"/></div>
      : media?.kind === "gif" && <div className="clip-preview"><p>{media.name}</p><GifPlayer key={media.id} id={media.id} title="Vista previa de tu GIF"/></div>}
    {(media || file) && <button className="text-button" type="button" onClick={onClear}>Quitar archivo del escenario</button>}
  </fieldset>;
}
