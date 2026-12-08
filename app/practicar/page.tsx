"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ChildExperience from "../components/child-experience";
import SessionSummary from "../components/session-summary";
import { defaults, type Preferences } from "../components/shared";
import type { Scenario } from "../lib/scenarios";
import { downloadJson } from "../lib/evaluation";
import {
  currentScenario,
  completeStory,
  skipUnavailable,
  interruptSession,
  type PracticeSession,
} from "../lib/sessions";

function PracticeContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session");

  const [session, setSession] = useState<PracticeSession | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [loading, setLoading] = useState(true);
  const [unsaved, setUnsaved] = useState<PracticeSession | null>(null);
  const [warning, setWarning] = useState("");
  const [showSummary, setShowSummary] = useState(false);

  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!sessionId) {
        setLoading(false);
        return;
      }
      try {
        const [sessionRes, scenariosRes, meRes] = await Promise.all([
          fetch(`/api/sessions/${encodeURIComponent(sessionId)}`),
          fetch("/api/scenarios"),
          fetch("/api/auth/me"),
        ]);
        if (!active) return;

        if (sessionRes.ok) {
          const data = await sessionRes.json();
          setSession(data.session ?? null);
        }
        if (scenariosRes.ok) {
          const data = await scenariosRes.json();
          setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
        }
        if (meRes.ok) {
          const data = await meRes.json();
          if (data.user?.preferences) {
            setPreferences({ ...defaults, ...data.user.preferences });
          }
        }
      } catch {
        if (active) {
          setWarning("No se pudo conectar con el servidor. Pide ayuda a tu acompañante.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [sessionId]);

  const activeSession = unsaved ?? session;
  const scenario = activeSession ? currentScenario(activeSession, scenarios) : undefined;

  useEffect(() => {
    heading.current?.focus();
  }, [activeSession?.phase, showSummary, scenario?.id]);

  useEffect(() => {
    if (!unsaved) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [unsaved]);

  async function persist(next: PracticeSession) {
    setSession(next);
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(next.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      setSession(data.session);
      setUnsaved(null);
      setWarning("");
    } catch {
      setUnsaved(next);
      setWarning(
        "No se pudo guardar el progreso en el servidor. Pide ayuda a tu acompañante. No cierres esta página: puedes reintentar o descargar el registro al terminar."
      );
    }
  }

  function stop() {
    if (activeSession) {
      persist(interruptSession(activeSession, scenario ?? undefined, new Date().toISOString()));
    }
  }

  const warningPanel = (
    <div role="status">
      {warning && (
        <div className="info-box">
          <p>{warning}</p>
          {activeSession && (
            <button className="button secondary" onClick={() => persist(activeSession)}>
              Reintentar guardado
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <main className="practice-wait">
        <h1>Preparando la actividad…</h1>
        <p>Un momento mientras cargamos las historias.</p>
      </main>
    );
  }

  if (!activeSession) {
    return (
      <main className="practice-wait">
        <h1>Preparemos una historia juntos.</h1>
        <p>Pide a tu acompañante que elija las historias antes de comenzar.</p>
        <Link className="button primary" href="/adultos">
          Ir con mi acompañante
        </Link>
      </main>
    );
  }

  if (activeSession.phase === "activity" && scenario) {
    return (
      <>
        {warningPanel}
        <ChildExperience
          key={`${activeSession.id}:${activeSession.cursor}`}
          scenario={scenario}
          preferences={preferences}
          progress={activeSession.progress}
          position={activeSession.cursor + 1}
          total={activeSession.scenarioIds.length}
          onChange={(progress) => persist({ ...activeSession, progress })}
          onInterrupt={stop}
          onComplete={() => persist(completeStory(activeSession, scenario, new Date().toISOString()))}
        />
      </>
    );
  }

  return (
    <main className={`practice-wait ${preferences.largeText ? "large-text" : ""}`}>
      {activeSession.phase === "introduction" ? (
        <>
          <h1 ref={heading} tabIndex={-1}>
            Vamos a explorar{" "}
            {activeSession.scenarioIds.length === 1
              ? "1 historia"
              : `${activeSession.scenarioIds.length} historias`}
            .
          </h1>
          <p>Después, le darás el dispositivo a tu acompañante.</p>
          <div className="completion-actions">
            <button
              className="button primary"
              onClick={() => persist({ ...activeSession, phase: "activity" })}
            >
              Empezar
            </button>
            <button className="button secondary" onClick={stop}>
              Terminar por hoy
            </button>
          </div>
        </>
      ) : activeSession.phase === "activity" ? (
        <>
          <h1 ref={heading} tabIndex={-1}>
            Esta historia no está disponible.
          </h1>
          <p>Pide ayuda a tu acompañante.</p>
          <div className="completion-actions">
            <button
              className="button primary"
              onClick={() => persist(skipUnavailable(activeSession, scenarios, new Date().toISOString()))}
            >
              Continuar sin esta historia
            </button>
            <button className="button secondary" onClick={stop}>
              Terminar por hoy
            </button>
          </div>
        </>
      ) : !showSummary ? (
        <>
          <h1 ref={heading} tabIndex={-1}>
            Terminamos por hoy.
          </h1>
          <p>Dale el dispositivo a tu acompañante.</p>
          <button className="button primary" onClick={() => setShowSummary(true)}>
            Ver resumen
          </button>
        </>
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1}>
            Espacio adulto
          </h1>
          <SessionSummary session={activeSession} />
          <div className="completion-actions">
            <button
              className="button secondary"
              onClick={() => {
                try {
                  downloadJson("emocontex-sesion.json", activeSession);
                } catch {
                  setWarning("No se pudo descargar el registro. Reintenta el guardado antes de salir.");
                }
              }}
            >
              Descargar sesión
            </button>
            <Link className="button primary" href="/adultos">
              Volver al espacio adulto
            </Link>
          </div>
          {unsaved && (
            <p role="alert">Esta sesión no está guardada. Descarga el registro antes de salir.</p>
          )}
        </>
      )}
      {warningPanel}
    </main>
  );
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <main className="practice-wait">
          <h1>Preparando la actividad…</h1>
        </main>
      }
    >
      <PracticeContent />
    </Suspense>
  );
}
