"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import ChildExperience from "../components/child-experience";
import EmotionFace from "../components/emotion-face";
import Icon from "../components/app-icon";
import SessionSummary from "../components/session-summary";
import { Logo, defaults, useStored, type Preferences } from "../components/shared";
import { initialScenarios, upgradeScenarioExamples, type Activity, type Scenario } from "../lib/scenarios";
import { downloadJson } from "../lib/evaluation";
import { activeSessionKey, sessionsKey, restoreSession, upsertSession, currentScenario, completeStory, skipUnavailable, interruptSession, type PracticeSession } from "../lib/sessions";

function PracticeShell({ children, largeText = false, recap = false }: { children: ReactNode; largeText?: boolean; recap?: boolean }) {
  return <div className={"practice-shell" + (largeText ? " large-text" : "") + (recap ? " practice-recap" : "")}>
    <header className="practice-header"><Logo/></header>
    <main className="practice-stage">{children}</main>
  </div>;
}

function StoryMark() {
  return <div className="practice-art practice-art-start" aria-hidden="true">
    <span className="practice-art-face practice-art-left"><EmotionFace emotion="Alegría" size={40}/></span>
    <span className="practice-art-face practice-art-right"><EmotionFace emotion="Sorpresa" size={40}/></span>
    <span className="practice-art-main"><Icon name="book" size={45}/></span>
    <span className="practice-art-sparkle"><Icon name="sparkles" size={23}/></span>
  </div>;
}

function HandoffMark() {
  return <div className="practice-art practice-art-handoff" aria-hidden="true">
    <span className="practice-art-main"><Icon name="people" size={55}/></span>
    <span className="practice-art-sparkle"><Icon name="check" size={20}/></span>
  </div>;
}

export default function PracticePage() {
  const [prepared] = useStored<unknown>(activeSessionKey, null, "sessionStorage");
  const [sessions, setSessions] = useStored<PracticeSession[]>(sessionsKey, []);
  const [legacy] = useStored<Activity[]>("emocontex-activities-v1", []);
  const [storedScenarios] = useStored<Scenario[]>("emocontex-scenarios-v1", initialScenarios);
  const scenarios = upgradeScenarioExamples(storedScenarios);
  const [preferences] = useStored<Preferences>("emocontex-preferences-v1", defaults);
  const [unsaved, setUnsaved] = useState<PracticeSession | null>(null);
  const [warning, setWarning] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const initial = restoreSession(prepared, legacy);
  const session = unsaved ?? (initial && restoreSession(sessions.find(item => item.id === initial.id) ?? initial, legacy));
  const scenario = session && currentScenario(session, scenarios);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [session?.phase, showSummary, scenario?.id]);

  useEffect(() => {
    if (!unsaved) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [unsaved]);

  function persist(next: PracticeSession) {
    try {
      setSessions(upsertSession(sessions, next));
      setUnsaved(null);
      setWarning("");
    } catch {
      setUnsaved(next);
      setWarning("No se pudo guardar el progreso. Pide ayuda a tu acompañante. No cierres esta página: puedes reintentar o descargar el registro al terminar.");
    }
  }

  function stop() {
    if (session) persist(interruptSession(session, scenario ?? undefined, new Date().toISOString()));
  }

  const warningPanel = warning && <div role="status" className="practice-warning info-box">
    <p>{warning}</p>
    {session && <button className="button secondary" onClick={() => persist(session)}>Reintentar guardado</button>}
  </div>;

  if (!session) return <PracticeShell largeText={preferences.largeText}>
    <section className="practice-card">
      <StoryMark/>
      <h1>Preparemos una historia juntos.</h1>
      <Link className="button primary practice-single-action" href="/adultos"><Icon name="people" size={19}/>Ir con mi acompañante</Link>
    </section>
  </PracticeShell>;

  if (session.phase === "activity" && scenario) return <>
    {warningPanel}
    <ChildExperience key={session.id + ":" + session.cursor} scenario={scenario} preferences={preferences} progress={session.progress}
      position={session.cursor + 1} total={session.scenarioIds.length} onChange={progress => persist({ ...session, progress })}
      onInterrupt={stop} onComplete={() => persist(completeStory(session, scenario, new Date().toISOString()))}/>
  </>;

  if (session.phase === "handoff" && showSummary) return <PracticeShell largeText={preferences.largeText} recap>
    <div className="practice-recap-layout">
      <header className="practice-recap-heading">
        <span className="practice-recap-icon"><Icon name="chart" size={27}/></span>
        <div><p>Espacio adulto</p><h1 ref={heading} tabIndex={-1}>Resumen de la sesión</h1></div>
      </header>
      <SessionSummary session={session} showHeading={false}/>
      {unsaved && <p role="alert" className="practice-unsaved">Esta sesión no está guardada. Descarga el registro antes de salir.</p>}
      {warningPanel}
      <div className="practice-actions">
        <button className="button secondary" onClick={() => {
          try { downloadJson("emocontex-sesion.json", session); }
          catch { setWarning("No se pudo descargar el registro. Intenta otra vez."); }
        }}><Icon name="download" size={19}/>Descargar sesión</button>
        <Link className="button primary" href="/adultos" onClick={() => {
          try { sessionStorage.removeItem(activeSessionKey); } catch { /* Returning to the adult remains available. */ }
        }}>Volver al espacio adulto<Icon name="arrow" size={19}/></Link>
      </div>
    </div>
  </PracticeShell>;

  const count = session.scenarioIds.length;
  return <PracticeShell largeText={preferences.largeText}>
    <section className="practice-card">
      {session.phase === "introduction" ? <>
        <StoryMark/>
        <h1 ref={heading} tabIndex={-1}>{count === 1 ? "Una historia" : count + " historias"}</h1>
        <div className="practice-actions practice-start-actions">
          <button className="button primary" onClick={() => persist({ ...session, phase: "activity" })}>
            Empezar<Icon name="arrow" size={21}/>
          </button>
          <button className="button secondary" onClick={stop}>Terminar por hoy</button>
        </div>
      </> : session.phase === "activity" ? <>
        <StoryMark/>
        <h1 ref={heading} tabIndex={-1}>Esta historia no está disponible.</h1>
        <div className="practice-actions">
          <button className="button primary" onClick={() => persist(skipUnavailable(session, scenarios, new Date().toISOString()))}>
            Continuar sin esta historia<Icon name="arrow" size={19}/>
          </button>
          <button className="button secondary" onClick={stop}>Terminar por hoy</button>
        </div>
      </> : <>
        <HandoffMark/>
        <h1 ref={heading} tabIndex={-1}>Terminamos por hoy.</h1>
        <p className="practice-instruction">Dale el dispositivo a tu acompañante.</p>
        <button className="button primary practice-single-action" onClick={() => setShowSummary(true)}>
          Ver resumen<Icon name="arrow" size={19}/>
        </button>
      </>}
    </section>
    {warningPanel}
  </PracticeShell>;
}
