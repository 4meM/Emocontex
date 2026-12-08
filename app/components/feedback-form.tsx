"use client";

import { useEffect, useState } from "react";
import { Modal } from "./shared";
import { downloadJson, type Feedback } from "../lib/evaluation";

export default function FeedbackForm({ screen, onClose }: { screen: string; onClose: () => void }) {
  const [entries, setEntries] = useState<Feedback[]>([]);
  const [context, setContext] = useState(screen);
  const [observation, setObservation] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/feedback")
      .then((res) => (res.ok ? res.json() : { feedback: [] }))
      .then((data) => {
        if (active && Array.isArray(data.feedback)) setEntries(data.feedback);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <Modal title="Comentarios para el equipo" onClose={onClose}>
      <form
        className="session-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!observation.trim()) {
            setInvalid(true);
            setMessage("Describe qué ocurrió antes de guardar.");
            return;
          }
          setSaving(true);
          try {
            const res = await fetch("/api/feedback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                screen: context,
                observation: observation.trim(),
                suggestion: suggestion.trim(),
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              setMessage(data.error || "No se pudo guardar el comentario.");
              setSaving(false);
              return;
            }
            setEntries((prev) => [...prev, data.entry]);
            setObservation("");
            setSuggestion("");
            setInvalid(false);
            setMessage("Comentario guardado en la base de datos del equipo.");
          } catch {
            setMessage("Error de conexión. Vuelve a intentarlo.");
          } finally {
            setSaving(false);
          }
        }}
      >
        <p id="feedback-privacy">
          Describe la interfaz o la actividad, sin nombres ni datos personales de niños. Los comentarios se registran en el servidor para revisión del equipo.
        </p>
        <label>
          Pantalla o actividad
          <select value={context} onChange={(event) => setContext(event.target.value)}>
            {["Resumen", "Acompañamiento", "Biblioteca", "Seguimiento", "Actividad infantil"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          ¿Qué ocurrió?
          <textarea
            required
            maxLength={1200}
            rows={4}
            value={observation}
            aria-invalid={invalid}
            aria-describedby="feedback-privacy feedback-message"
            onChange={(event) => {
              setObservation(event.target.value);
              setInvalid(false);
            }}
          />
        </label>
        <label>
          ¿Qué mejorarías? (opcional)
          <textarea
            maxLength={1200}
            rows={3}
            value={suggestion}
            onChange={(event) => setSuggestion(event.target.value)}
          />
        </label>
        <p id="feedback-message" role="status">
          {message}
        </p>
        <button className="button primary" type="submit" disabled={saving}>
          {saving ? "Guardando…" : "Guardar comentario"}
        </button>
      </form>
      <details className="evaluation-disclosure">
        <summary>Comentarios registrados ({entries.length})</summary>
        {entries.length ? (
          <>
            <ul className="feedback-list">
              {[...entries].reverse().map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.screen}</strong>
                  <p>{entry.observation}</p>
                  {entry.suggestion && <p>Sugerencia: {entry.suggestion}</p>}
                </li>
              ))}
            </ul>
            <button
              className="button secondary"
              onClick={() => {
                try {
                  downloadJson("emocontex-comentarios.json", { version: 1, feedback: entries });
                } catch {
                  setMessage("No se pudo exportar. Vuelve a intentarlo.");
                }
              }}
            >
              Exportar comentarios
            </button>
          </>
        ) : (
          <p>Aún no hay comentarios registrados.</p>
        )}
      </details>
    </Modal>
  );
}
