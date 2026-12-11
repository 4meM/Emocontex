import Image from "next/image";
import { useEffect, useId, useState, type Dispatch, type SetStateAction } from "react";
import type { Scenario } from "../lib/scenarios";
import { causeChoices, expectedCause, pictogramSource, storyCauseSuggestions, type CauseChoice, type CauseExercise, type PictogramIndex } from "../lib/cause-choices";
import Icon from "./app-icon";

let pendingIndex: Promise<PictogramIndex | null> | undefined;

function loadIndex() {
  pendingIndex ??= fetch("/pictogramas/arasaac/indice-es.json")
    .then(response => {
      if (!response.ok) throw new Error("Índice no disponible");
      return response.json() as Promise<PictogramIndex>;
    })
    .catch(() => { pendingIndex = undefined; return null; });
  return pendingIndex;
}

function Picture({ id }: { id: number }) {
  const [source, setSource] = useState(() => pictogramSource(id));
  return <Image src={source} width={96} height={96} alt="" unoptimized referrerPolicy="no-referrer"
    onError={() => setSource(pictogramSource(6564))}/>;
}

function ChoicePicture({ choice, editable = false }: { choice: CauseChoice; editable?: boolean }) {
  if (choice.image) return <span className="cause-pictograms">
    <Image className="cause-own-image" src={choice.image} width={384} height={216} alt="" unoptimized/>
  </span>;

  if (editable && !choice.pictograms.length) {
    return <span className="cause-pictograms cause-image-empty">Agrega una imagen</span>;
  }
  return <span className="cause-pictograms">
    {(choice.pictograms.length ? choice.pictograms : [6564]).map(id => <Picture key={id} id={id}/>)}
  </span>;
}

function editOption(current: CauseExercise, position: number, update: Partial<CauseChoice>): CauseExercise {
  const options: CauseExercise["options"] = [...current.options];
  options[position] = { ...options[position], ...update };
  return { ...current, options };
}

async function preparePicture(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error("Elige una imagen PNG, JPG o WebP de hasta 8 MB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 384 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo preparar la imagen.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } finally {
    bitmap.close();
  }
}

export function CauseEditor({ id, story, exercise, onChange, disabled }: {
  id: string;
  story: string;
  exercise: CauseExercise;
  onChange: Dispatch<SetStateAction<CauseExercise>>;
  disabled: boolean;
}) {
  const answerGroup = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!story) return;
    let active = true;
    void loadIndex().then(index => {
      if (!active) return;
      onChange(current => {
        if (current.options.every(choice => choice.text.trim())) return current;
        const source = current.options[current.correctIndex].text.trim()
          || current.options.find(choice => choice.text.trim())?.text.trim();
        let suggestions: CauseChoice[];
        if (source) {
          const inferred = causeChoices({ id, story, cause: source }, index ?? undefined);
          suggestions = inferred.hasStoryAlternative ? inferred.options.filter(choice => choice.text !== source) : [];
        } else {
          suggestions = storyCauseSuggestions(story, index ?? undefined);
        }
        if (!suggestions.length) return current;
        const options: CauseExercise["options"] = [...current.options];
        for (const position of [0, 1] as const) {
          const choice = options[position];
          if (choice.text.trim()) continue;
          const suggestion = suggestions.shift();
          if (suggestion) options[position] = { ...choice, ...suggestion };
        }
        return { ...current, options };
      });
    });
    return () => { active = false; };
  }, [id, story, onChange]);

  async function uploadPicture(position: number, file: File) {
    setBusy(true);
    setMessage("");
    try {
      const image = await preparePicture(file);
      onChange(current => editOption(current, position, { image }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cargar la imagen.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="cause-choices cause-preview" aria-label="¿Por qué podría sentirse así?" aria-busy={busy}>
    <h3>¿Por qué podría sentirse así?</h3>
    <p className="cause-preview-note">Escribe dos acciones de la historia. Haz clic en la tarjeta que explica la emoción.</p>
    <div className="cause-options" role="group" aria-label="Opciones del porqué">
      {exercise.options.map((choice, position) => {
        const number = position + 1;
        const active = exercise.correctIndex === position;
        return <div className="cause-option-editor" key={number}>
          <div className={`cause-choice cause-edit-card ${active ? "selected" : ""}`}>
            <label className="cause-card-hit-area">
              <input type="radio" name={answerGroup} aria-label={`Marcar opción ${number} como correcta`}
                checked={active} disabled={disabled || busy} onChange={() => onChange(current => ({
                  ...current, correctIndex: position === 0 ? 0 : 1,
                }))}/>
              <ChoicePicture choice={choice} editable/>
            </label>
            <label className="cause-card-text">Texto de la opción {number}
              <input value={choice.text} disabled={disabled || busy} maxLength={300}
                onChange={event => {
                  const text = event.target.value;
                  onChange(current => editOption(current, position, { text }));
                }}/>
            </label>
          </div>
          <label className="cause-image-upload button secondary">Cambiar imagen
            <input type="file" aria-label={`Cambiar imagen de la opción ${number}`} accept="image/png,image/jpeg,image/webp"
              disabled={disabled || busy} onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void uploadPicture(position, file);
              }}/>
          </label>
          {choice.image && <button type="button" className="text-button" disabled={disabled || busy}
            onClick={() => onChange(current => editOption(current, position, { image: undefined }))}>Volver al pictograma</button>}
        </div>;
      })}
    </div>
    {message && <p role="status" className="cause-preview-note">{message}</p>}
    <p className="pictogram-credit">Pictogramas ARASAAC · Sergio Palao · Gobierno de Aragón · CC BY-NC-SA</p>
  </section>;
}

export default function CauseChoices({ scenario, selected, onSelect }: {
  scenario: Pick<Scenario, "id" | "story" | "cause" | "causeExercise">;
  selected: string;
  onSelect: (choice: string) => void;
}) {
  const [index, setIndex] = useState<PictogramIndex | null>();
  const exercise = scenario.causeExercise;
  useEffect(() => {
    if (exercise) return;
    let active = true;
    void loadIndex().then(loaded => { if (active) setIndex(loaded); });
    return () => { active = false; };
  }, [exercise]);

  const loading = !exercise && index === undefined;
  const options = exercise?.options ?? causeChoices(scenario, index ?? undefined).options;
  const correct = expectedCause(scenario);

  return <section className="cause-choices" aria-label="Elige una causa" aria-busy={loading}>
    {loading ? <p role="status" className="cause-preview-note">Cargando las imágenes…</p> : <>
      <div className="cause-options">
        {options.map(choice => <button type="button" className={`cause-choice ${selected === choice.text ? "selected" : ""}`}
          aria-pressed={selected === choice.text} key={choice.text} onClick={() => onSelect(choice.text)}>
          <ChoicePicture choice={choice}/>
          <span className="cause-option-text">{choice.text}</span>
        </button>)}
      </div>
      {selected && <div className="child-feedback" role="status">
        <Icon name={selected === correct ? "check" : "leaf"}/>
        <p>{selected === correct ? "¡Encontraste la pista!" : "Mira la historia otra vez."}</p>
      </div>}
      <p className="pictogram-credit">Pictogramas ARASAAC · Sergio Palao · Gobierno de Aragón · CC BY-NC-SA</p>
    </>}
  </section>;
}
