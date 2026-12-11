import catalog from "../../datasets/emocontex-dataset-piloto.json";
import type { Context, Emotion } from "./scenarios";

export type ScenarioAttachment =
  | { kind: "clip"; id: string }
  | { kind: "gif"; id: string; name: string };

type DatasetClip = {
  id: string;
  emocion: Emotion;
  titulo: string;
  contexto: Context;
  causaPropuesta: string | null;
  gif?: { desde: number; segundos: number };
  fuente: { url: string; autor: string; proveedor: string };
  revision: { observacion?: string };
};

export const datasetClips: DatasetClip[] = catalog.escenas as DatasetClip[];

const clipStories: Record<string, [story: string, cause: string]> = {
  "alegria-1": ["Los niños juegan al fútbol. Su equipo marca un gol y todos se abrazan.", "Su equipo marcó un gol."],
  "alegria-2": ["Su familia lo acompaña. El niño logra avanzar en bicicleta y todos aplauden.", "Logró avanzar en bicicleta."],
  "alegria-6": ["Los niños cocinan con su mamá. Le ponen harina en la cara y ella se ríe.", "Le pusieron harina en la cara."],
  "alegria-7": ["Su familia se acerca a él en el parque. El niño se ríe al atrapar las burbujas.", "Jugó con burbujas en el parque."],
  "alegria-8": ["Dos amigos miran la pantalla. Uno levanta los brazos para celebrar.", "Celebraron una jugada."],
  "tristeza-3": ["Dos personas miran el marcador. Su equipo va perdiendo y bajan la mirada.", "Su equipo va perdiendo."],
  "tristeza-6": ["Dos personas esperan el tren. Se despiden y una camina hacia el tren.", "Su acompañante se despidió."],
  "miedo-6": ["La niña se sienta en la silla. El dentista le acerca una herramienta.", "Vio la herramienta del dentista."],
  "enojo-4": ["La persona apoya las manos en la mesa. Intenta mover una pieza del rompecabezas y le cuesta.", "Le costó resolver el rompecabezas."],
  "enojo-6": ["El jugador levanta el bate. Intenta golpear la pelota y falla.", "No logró golpear la pelota."],
  "enojo-7": ["Una persona mira la computadora. Intenta escribir varias veces y arruga la hoja.", "Se le complicó escribir y arrugó el papel."],
  "enojo-8": ["La persona toma una hoja. Lo que escribe no le sale como quiere y arruga el papel.", "Lo que escribió no le salió como quería."],
  "sorpresa-1": ["Una niña desata la cinta. Abre la caja, encuentra un peluche y lo abraza.", "Encontró un peluche en la caja."],
  "sorpresa-2": ["La niña mira a su hermano. Él le lleva una torta con velas y ella sonríe.", "Le llevaron una torta."],
  "sorpresa-4": ["La mujer quita la cinta. Abre la caja de regalo y mira dentro.", "Vio lo que había al abrir el regalo."],
  "sorpresa-6": ["La familia se reúne. Una mujer abre la caja de regalo y da un abrazo.", "Abrió el regalo de su familia."],
  "sorpresa-7": ["Una mujer mira el teléfono. Su papá se acerca y ella sonríe al verlo.", "Su papá apareció de repente."],
  "asco-5": ["Dos niños sostienen un trozo de fruta. Uno prueba el limón y hace una mueca.", "Probó un limón ácido."],
  "asco-6": ["El niño estira las manos. Prueba el brócoli y hace una mueca.", "Probó el brócoli y no le gustó."],
  "asco-7": ["Una niña sostiene una rodaja de limón. La muerde y hace una mueca.", "Mordió un limón ácido."],
};

export function defaultClipTemplate(emotion: Emotion, context: Context, available: string[]) {
  const clip = datasetClips.find(item => item.emocion === emotion && item.contexto === context &&
    available.includes(item.id) && Object.hasOwn(clipStories, item.id));
  if (!clip) return undefined;
  const [story, cause] = clipStories[clip.id];
  return { clipId: clip.id, title: clip.titulo, story, cause };
}

export function datasetClipUrl(id: string, format: "mp4" | "gif" | "jpg" = "mp4") {
  return `/datasets/media/${encodeURIComponent(id)}.${format}`;
}

export function findDatasetClip(id: string, emotion: Emotion, context: Context) {
  return datasetClips.find(clip => clip.id === id && clip.emocion === emotion && clip.contexto === context);
}
