"use client";

import { useCallback, useRef, useState, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo, Modal, useStored, defaults, type Preferences } from "./shared";
import NarrationSettings from "./narration-settings";
import FeedbackForm from "./feedback-form";
import { completedActivities, downloadJson, hasScenarioContent } from "../lib/evaluation";
import SessionSetup from "./session-setup";
import SessionSummary from "./session-summary";
import { createSession, activeSessionKey, sessionsKey, sessionActivities, type PracticeSession } from "../lib/sessions";
import Icon, { type IconName } from "./app-icon";
import ScenarioVisual, { ScenarioThumbnail } from "./scenario-visual";
import ScenarioMediaPicker from "./scenario-media-picker";
import { CauseEditor } from "./cause-choices";
import { gifSizeLimit, hasGifHeader, removeGif, storeGif } from "../lib/local-gifs";
import { defaultClipTemplate, findDatasetClip } from "../lib/scenario-media";
import { hasEmotionFeedbackClue, initialCauseExercise, type CauseExercise } from "../lib/cause-choices";
import { contexts, emotionFeedbackLimit, emotions, initialScenarios, upgradeScenarioExamples, type Activity, type Context, type Emotion, type Scenario } from "../lib/scenarios";

type View = "library" | "summary" | "children" | "progress";
function Badge({ status }: { status: Scenario["status"] }) {
  return <span className={`status-badge ${status}`}><Icon name={status === "published" ? "check" : status === "review" ? "clock" : "edit"} size={12}/>{status === "published" ? "Publicado" : status === "review" ? "En revisión" : "Borrador"}</span>;
}
export default function Workspace({ availableClips }: { availableClips: string[] }) {
  const router = useRouter();
  const [preparing, setPreparing] = useState<{ initial?: string } | null>(null);
  // Presentation preference only; this does not grant access or verify identity.
  const [storedRole, setStoredRole] = useStored<unknown>("emocontex-adult-role-v1", "professional", "sessionStorage");
  const role = storedRole === "caregiver" ? "caregiver" : "professional";
  const [savedScenarios, setScenarios] = useStored<Scenario[]>("emocontex-scenarios-v1", initialScenarios);
  const scenarios = upgradeScenarioExamples(savedScenarios);
  const [legacyActivities] = useStored<Activity[]>("emocontex-activities-v1", []);
  const [sessions] = useStored<PracticeSession[]>(sessionsKey, []);
  const activities = sessionActivities(legacyActivities, sessions);
  const [preferences, setPreferences] = useStored<Preferences>("emocontex-preferences-v1", defaults);
  const [view, setView] = useState<View>("summary");
  const [context, setContext] = useState("Todos");
  const [emotion, setEmotion] = useState("Todas");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Scenario | "new" | null>(null);
  const [preview, setPreview] = useState<Scenario | null>(null);
  const [settings, setSettings] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [saveWarning, setSaveWarning] = useStored<string | null>("emocontex-save-warning", null, "sessionStorage");
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const published = scenarios.filter(s => s.status === "published");
  const reviewCount = scenarios.filter(s => s.status === "review").length;
  const filtered = scenarios.filter(s => (context === "Todos" || s.context === context) && (emotion === "Todas" || s.emotion === emotion) && (status === "all" || s.status === status) && `${s.title} ${s.description}`.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es")));
  const totalPages = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * 6, currentPage * 6);
  const navigate = (next: View) => { setView(next); setMobileNav(false); setNotice(""); };
  const persistScenarios = (next: Scenario[]) => { try { setScenarios(next); return true; } catch { setNotice("No se pudo guardar. Habilita el almacenamiento del navegador e inténtalo otra vez."); return false; } };
  const updatePreferences = (next: Preferences) => { try { setPreferences(next); } catch { setNotice("No se pudieron guardar las preferencias. Revisa el almacenamiento del navegador."); } };
  function prepareSession() {
    if (published.length) setPreparing({});
    else setNotice("Publica primero un escenario desde la biblioteca.");
  }

  function exportLibrary() {
    const blob = new Blob([JSON.stringify({ version: 1, mode: "demo", scenarios }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "emocontex-escenarios.json"; link.click(); URL.revokeObjectURL(url);
    setNotice("Biblioteca exportada. El archivo contiene los escenarios guardados en este navegador.");
  }
  return <div className={`app-shell ${preferences.largeText ? "large-text" : ""} ${preferences.reducedMotion ? "reduce-motion" : ""}`}>
    <a className="skip-link" href="#main-content">Saltar al contenido</a>
    <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
      <Logo/><div className="workspace-label">ESPACIO ADULTO</div>
      <label className="role-selector">Voy a acompañar como<select value={role} onChange={e => { try { setStoredRole(e.target.value === "caregiver" ? "caregiver" : "professional"); navigate("summary"); } catch { setNotice("No pudimos guardar el espacio elegido. Habilita el almacenamiento del navegador."); } }}><option value="professional">Profesional</option><option value="caregiver">Familiar o cuidador</option></select></label><nav aria-label="Navegación principal">
        {([{ key: "summary", name: "Resumen", icon: "grid" }, { key: "children", name: "Acompañamiento", icon: "people" }, { key: "library", name: "Biblioteca de escenarios", icon: "book" }] as const).filter(item => role === "professional" || item.key !== "library").map(item => <button key={item.key} className={`nav-item ${view === item.key ? "active" : ""}`} aria-current={view === item.key ? "page" : undefined} onClick={() => navigate(item.key)}><Icon name={item.icon}/><span>{item.name}</span>{item.key === "library" && <span className="nav-count">{scenarios.length}</span>}</button>)}
        {role === "professional" && <button className="nav-item" onClick={() => { setEditor("new"); setMobileNav(false); }}><Icon name="sparkles"/><span>Crear escenario</span></button>}
        <button className={`nav-item ${view === "progress" ? "active" : ""}`} onClick={() => navigate("progress")} aria-current={view === "progress" ? "page" : undefined}><Icon name="chart"/><span>Progreso y seguimiento</span></button>
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={() => setSettings(true)}><Icon name="settings"/><span>Preferencias sensoriales</span></button>
        <button className="nav-item" onClick={() => { setFeedback(true); setMobileNav(false); }}><Icon name="edit"/><span>Compartir comentarios</span></button>
        <button className="nav-item" onClick={() => setHelp(true)}><Icon name="help"/><span>Ayuda y orientación</span></button>
        <div className="professional"><span className="avatar"><Icon name="people" size={20}/></span><div><strong>Espacio adulto</strong><span>Preparación y acompañamiento</span></div><button className="icon-button" aria-label="Ver acompañamiento" onClick={() => navigate("children")}><Icon name="chevron" size={17}/></button></div>
      </div>
    </aside>
    <div className="workspace"><header className="topbar"><div className="breadcrumb"><button className="icon-button mobile-menu" aria-label="Abrir navegación" aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}><Icon name="grid"/></button><span>Mi espacio</span><Icon name="chevron" size={13}/><strong>{view === "library" ? "Biblioteca de escenarios" : view === "summary" ? "Resumen" : view === "children" ? "Acompañamiento" : "Progreso y seguimiento"}</strong></div><div className="topbar-actions"><span className="safe-label"><span/>Guardado en este navegador</span><span className="topbar-divider"/>{role === "professional" && <button className="notification-button icon-button" aria-label={`Ver ${reviewCount} escenarios pendientes de revisión`} onClick={() => { navigate("library"); setStatus("review"); setContext("Todos"); setEmotion("Todas"); setSearch(""); setPage(1); }}><Icon name="bell"/>{reviewCount > 0 && <span className="notification-dot"/>}</button>}<span className="avatar small-avatar" aria-hidden="true"><Icon name="people" size={16}/></span></div></header>
      <main id="main-content" className="main-content">{saveWarning && <div className="info-box" role="alert"><p>{saveWarning}</p><button className="text-button" onClick={() => { try { setSaveWarning(null); } catch { setNotice("No se pudo cerrar el aviso."); } }}>Cerrar aviso</button></div>}
        {view === "library" ? <>
          <div className="page-heading"><div><h1>Biblioteca de escenarios<span className="heading-dot">.</span></h1><p>Crea, revisa y publica historias para las actividades.</p></div><button className="button primary" onClick={() => setEditor("new")}><Icon name="plus" size={18}/>Crear escenario</button></div>
          <div className="overview-strip"><div className="overview-intro"><span className="overview-icon"><Icon name="book" size={22}/></span><div><strong>Estado de la biblioteca</strong></div></div><div className="mini-stats"><div><strong>{scenarios.length}</strong><span>Escenarios</span></div><span className="stat-divider"/><div><strong>{published.length}<span className="tiny-dot green"/></strong><span>Publicados</span></div><span className="stat-divider"/><div><strong>{reviewCount}<span className="tiny-dot amber"/></strong><span>En revisión</span></div></div></div>
          <section className="library-tools" aria-label="Filtros de escenarios"><div className="tools-top"><div className="tabs" aria-label="Estado"><button className={status === "all" ? "selected" : ""} aria-pressed={status === "all"} onClick={() => { setStatus("all"); setPage(1); }}>Todos los escenarios <span>{scenarios.length}</span></button><button className={status === "published" ? "selected" : ""} aria-pressed={status === "published"} onClick={() => { setStatus("published"); setPage(1); }}>Publicados</button><button className={status === "review" ? "selected" : ""} aria-pressed={status === "review"} onClick={() => { setStatus("review"); setPage(1); }}>En revisión <span>{reviewCount}</span></button><button className={status === "draft" ? "selected" : ""} aria-pressed={status === "draft"} onClick={() => { setStatus("draft"); setPage(1); }}>Borradores</button></div><label className="search-box"><Icon name="search" size={17}/><input aria-label="Buscar escenarios" placeholder="Buscar una historia…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/><span className="search-hint">⌕</span></label></div>
            <div className="filter-row"><div className="context-filters"><span className="filter-label"><Icon name="pin" size={15}/>Contexto</span>{["Todos", ...contexts].map(item => <button key={item} className={`filter-chip ${context === item ? "chosen" : ""}`} aria-pressed={context === item} onClick={() => { setContext(item); setPage(1); }}>{item}</button>)}</div><label className="emotion-filter"><span className="emotion-filter-icon">☺</span><select aria-label="Filtrar por emoción" value={emotion} onChange={e => { setEmotion(e.target.value); setPage(1); }}><option value="Todas">Todas las emociones</option>{emotions.map(item => <option key={item}>{item}</option>)}</select></label></div>
          </section>
          <div className="results-heading"><span>{filtered.length} historias para acompañar</span></div>
          <section className="scenario-grid" aria-label="Escenarios disponibles">{visible.map(s => <article className="scenario-card" key={s.id}><div className="card-art"><ScenarioThumbnail key={s.media?.id} scenario={s} large/><span className="context-badge"><Icon name={s.context === "Hogar" ? "home" : s.context === "Colegio" ? "book" : s.context === "Amigos" ? "people" : "pin"} size={12}/>{s.context}</span><span className="age-badge">{s.age}</span></div><div className="card-body"><div className="card-status-row"><span className={`emotion-badge emotion-${s.emotion}`}><span/>{s.emotion}</span><Badge status={s.status}/></div><h2>{s.title}</h2><p className="card-description">{s.description}</p><div className="card-meta"><span><Icon name="book" size={13}/>Historia guiada</span><span><Icon name="sound" size={13}/>Audio opcional</span></div><div className="card-footer"><button className="text-button" onClick={() => setEditor(s)} aria-label={`Editar ${s.title}`}><Icon name="edit" size={15}/>Editar</button><button className={`button card-action ${s.status !== "published" ? "review-action" : ""}`} onClick={() => s.status === "published" ? setPreview(s) : setEditor(s)}>{s.status === "published" ? <><Icon name="eye" size={15}/>Ver historia</> : <><Icon name="edit" size={15}/>Revisar {s.status === "draft" ? "borrador" : "historia"}</>}<Icon name="arrow" size={15}/></button></div></div></article>)}</section>
          {filtered.length === 0 && <div className="empty-state"><Icon name="search" size={34}/><h2>No encontramos esa historia</h2><p>Prueba con otra palabra o explora todos los escenarios.</p><button className="button secondary" onClick={() => { setContext("Todos"); setEmotion("Todas"); setStatus("all"); setSearch(""); setPage(1); }}>Limpiar filtros</button></div>}
          <div className="pagination-row"><span>Mostrando {filtered.length ? (currentPage - 1) * 6 + 1 : 0}–{Math.min(currentPage * 6, filtered.length)} de {filtered.length} escenarios</span><nav className="pagination" aria-label="Páginas de escenarios"><button aria-label="Página anterior" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><Icon name="chevron" size={16} style={{ transform: "rotate(180deg)" }}/></button>{Array.from({ length: totalPages }, (_, i) => <button key={i} aria-label={`Página ${i + 1}`} aria-current={currentPage === i + 1 ? "page" : undefined} className={currentPage === i + 1 ? "current" : ""} onClick={() => setPage(i + 1)}>{i + 1}</button>)}<button aria-label="Página siguiente" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}><Icon name="chevron" size={16}/></button></nav></div>
          <div className="bottom-note"><button className="text-button" onClick={exportLibrary}><Icon name="download" size={15}/>Exportar biblioteca</button></div>
        </> : <Dashboard role={role} view={view} sessions={sessions} activities={activities} scenarios={scenarios} onLibrary={() => role === "professional" ? navigate("library") : prepareSession()} onStart={prepareSession} onReview={() => { navigate("library"); setStatus("review"); }}/ >}
        <div className={notice ? "notice" : ""} role="status">{notice}{notice && <button className="icon-button" aria-label="Cerrar aviso" onClick={() => setNotice("")}><Icon name="close" size={16}/></button>}</div>
      </main>
      <footer className="app-footer"><Link href="/">Conocer EMOCONTEX</Link><span>Psicología y Computación <span className="footer-dot">·</span> Hecho con cuidado en Arequipa</span></footer>
    </div>
    {preparing && <SessionSetup scenarios={published} initial={preparing.initial} onClose={() => setPreparing(null)} onLaunch={ids => { try { sessionStorage.setItem(activeSessionKey, JSON.stringify(createSession(ids, scenarios, crypto.randomUUID(), new Date().toISOString()))); router.push("/practicar"); } catch { setNotice("No pudimos preparar la sesión. Habilita el almacenamiento del navegador."); setPreparing(null); } }}/> }
    {editor && <Editor scenario={editor === "new" ? null : editor} availableClips={availableClips} onClose={() => setEditor(null)} onSave={scenario => {
      const next = scenarios.some(item => item.id === scenario.id)
        ? scenarios.map(item => item.id === scenario.id ? scenario : item)
        : [...scenarios, scenario];
      if (!persistScenarios(next)) return false;
      setEditor(null);
      setNotice(scenario.status === "published" ? "Escenario publicado en la biblioteca." : "Cambios guardados. El escenario aún no está disponible en modo niño.");
      return true;
    }}/>}
    {preview && <Modal title={preview.title} onClose={() => setPreview(null)}><ScenarioVisual key={preview.id} scenario={preview}/><div className="preview-copy"><span className={`emotion-badge emotion-${preview.emotion}`}>{preview.emotion}</span><p>{preview.story}</p><div className="info-box"><Icon name="leaf"/><p>Una historia, una emoción y una explicación. Puedes detener la actividad en cualquier momento.</p></div><button className="button primary full-width" onClick={() => { setPreparing({ initial: preview.id }); setPreview(null); }}>Preparar esta historia<Icon name="arrow" size={18}/></button></div></Modal>}
    {settings && <Modal title="Un espacio a tu medida" onClose={() => setSettings(false)}><p className="muted">Estas preferencias se guardan en este navegador.</p>{([{ key: "sound", label: "Audio disponible", detail: "La historia solo se escucha cuando se solicita." }, { key: "largeText", label: "Texto más grande", detail: "Aumenta el tamaño de lectura de la plataforma." }, { key: "reducedMotion", label: "Movimiento reducido", detail: "Mantiene las interacciones sin animaciones." }] as const).map(item => <label className="preference-row" key={item.key}><span><strong>{item.label}</strong><small>{item.detail}</small></span><input type="checkbox" role="switch" checked={preferences[item.key]} onChange={e => updatePreferences({ ...preferences, [item.key]: e.target.checked })}/></label>)}{preferences.sound && <NarrationSettings preferences={preferences} onChange={updatePreferences}/>}<button className="button primary full-width" onClick={() => setSettings(false)}>Guardar y continuar<Icon name="check" size={18}/></button></Modal>}
    {feedback && <FeedbackForm screen={view === "library" ? "Biblioteca" : view === "progress" ? "Seguimiento" : view === "children" ? "Acompañamiento" : "Resumen"} onClose={() => setFeedback(false)}/>}
    {help && <Modal title="Te acompañamos paso a paso" onClose={() => setHelp(false)}><div className="help-steps"><div><span>1</span><section><h3>Prepara una historia</h3><p>Explora la biblioteca o crea un escenario. Revisa el texto, la emoción y su explicación.</p></section></div><div><span>2</span><section><h3>Revisa antes de publicar</h3><p>Los borradores no aparecen en el modo niño. La aprobación requiere la revisión de un profesional.</p></section></div><div><span>3</span><section><h3>Acompaña a su ritmo</h3><p>Abre una historia publicada y acompaña la actividad. El audio es opcional y siempre puedes hacer una pausa.</p></section></div></div><div className="info-box"><Icon name="shield"/><p>Los registros se guardan solo en este navegador. La narración puede usar servicios de voz en línea del navegador. No hay cuentas, permisos de acceso ni sincronización; elegir un espacio no verifica la identidad. No ingreses datos personales de niños. Borrar los datos del navegador elimina los registros. Las historias requieren revisión profesional; publicarlas no constituye una validación clínica.</p></div></Modal>}
  </div>;
}

function Dashboard({ role, view, sessions, activities, scenarios, onLibrary, onStart, onReview }: { role: "professional" | "caregiver"; view: View; sessions: PracticeSession[]; activities: Activity[]; scenarios: Scenario[]; onLibrary: () => void; onStart: () => void; onReview: () => void }) {
  const completed = completedActivities(activities);
  const [exportError, setExportError] = useState("");
  return <>
    <div className="page-heading"><div><h1>{view === "summary" ? "Resumen de actividades" : view === "children" ? "Preparar el acompañamiento" : "Seguimiento de actividades"}</h1><p>{view === "children" ? "Revisa el contenido y los apoyos antes de abrir el espacio infantil." : "Registros de este navegador, sin perfiles personales."}</p></div><button className="button primary" onClick={onStart}>Preparar una sesión<Icon name="arrow" size={18}/></button></div>
    {view === "children" ? <section className="panel accompaniment-panel"><h2>Antes de la actividad</h2><ol><li>Selecciona historias publicadas, revisa su contenido y ordénalas.</li><li>Comprueba con el profesional responsable que la situación sea adecuada.</li><li>Configura el audio y el tamaño del texto en Preferencias sensoriales.</li><li>Acuerda que pueden hacer una pausa o terminar cuando lo necesiten.</li></ol><p>Al terminar, podrás consultar las respuestas en Seguimiento. Los registros no se separan por niño: usa situaciones ficticias para evaluar la herramienta.</p></section> : <div className="dashboard-stats">{[{ name: "Actividades completadas", value: completed.length, icon: "check" }, { name: "Actividades interrumpidas", value: activities.length - completed.length, icon: "clock" }, { name: "Historias disponibles", value: scenarios.filter(s => s.status === "published").length, icon: "book" }].map(item => <div className="dashboard-stat" key={item.name}><Icon name={item.icon as IconName} size={24}/><strong>{item.value}</strong><span>{item.name}</span></div>)}</div>}
    {view === "summary" && role === "professional" && scenarios.some(s => s.status === "review") && <div className="summary-banner"><div><h2>Contenido pendiente de revisión</h2><p>{scenarios.filter(s => s.status === "review").length} escenarios requieren revisión antes de publicarse.</p></div><button className="button secondary" onClick={onReview}>Revisar escenarios<Icon name="arrow" size={16}/></button></div>}
    <section className="panel"><div className="section-heading"><h2>{view === "progress" ? "Historial de actividades" : "Actividad reciente"}</h2>{view === "progress" && activities.length > 0 && <button className="button secondary" onClick={() => { try { downloadJson("emocontex-actividades.json", { version: 2, activities, sessions }); setExportError(""); } catch { setExportError("No se pudo exportar el seguimiento. Vuelve a intentarlo."); } }}>Exportar seguimiento</button>}</div>
      {view === "progress" && completed.length > 0 && <div className="emotion-progress" aria-label="Actividades completadas por emoción de la historia">{emotions.map(item => { const count = completed.filter(a => a.emotion === item).length; return <div key={item}><span className={`emotion-badge emotion-${item}`}>{item}</span><div className="progress-track"><div style={{ width: `${count / completed.length * 100}%` }}/></div><span>{count} actividades</span></div>; })}</div>}
      {activities.length ? <div className="activity-list">{[...activities].reverse().slice(0, view === "progress" ? undefined : 3).map(a => <article key={a.id}><span className="activity-check"><Icon name={a.status === "interrupted" ? "clock" : "check"}/></span><div><strong>{a.title}</strong><p>Respuesta: {a.answer || "Sin respuesta"} · {new Date(a.date).toLocaleDateString("es-PE")}</p><p>Causa elegida: {a.cause || "Sin respuesta"}</p></div><span className={`status-badge ${a.status === "interrupted" ? "review" : "published"}`}>{a.status === "interrupted" ? "Interrumpida" : "Completada"}</span></article>)}</div> : <div className="empty-state"><h3>Aún no hay actividades registradas</h3><p>Prepara una sesión para explorar historias y consultar las respuestas aquí.</p><button className="button secondary" onClick={onLibrary}>{role === "professional" ? "Explorar la biblioteca" : "Elegir una historia"}<Icon name="arrow" size={16}/></button></div>}
      <p role="status">{exportError}</p>
    </section>
    {sessions.length > 0 && <section className="panel"><h2>Sesiones</h2>{[...sessions].reverse().slice(0, view === "progress" ? undefined : 3).map(session => <details className="session-history" key={session.id}><summary>{session.startedAt ? new Date(session.startedAt).toLocaleDateString("es-PE") : "Sesión anterior"} · {session.scenarioIds.length} historias · {session.phase === "handoff" ? "Finalizada" : "En curso"}</summary><SessionSummary session={session}/>{session.phase !== "handoff" && <Link className="button secondary" href="/practicar" onClick={event => { try { sessionStorage.setItem(activeSessionKey, JSON.stringify(session)); } catch { event.preventDefault(); setExportError("No se pudo retomar la sesión. Habilita el almacenamiento del navegador."); } }}>Retomar sesión</Link>}</details>)}</section>}
    {view === "progress" && <details className="evaluation-disclosure"><summary>Cómo interpretar estos registros</summary><p>Los recuentos describen el uso, no aciertos ni resultados clínicos. La emoción corresponde a la historia; la respuesta recoge lo que se seleccionó. Las actividades interrumpidas se muestran por separado. Estos datos no son una evaluación diagnóstica.</p></details>}
  </>;
}

function Editor({ scenario, availableClips, onClose, onSave }: {
  scenario: Scenario | null;
  availableClips: string[];
  onClose: () => void;
  onSave: (scenario: Scenario) => boolean;
}) {
  const [scenarioId] = useState(() => scenario?.id ?? crypto.randomUUID());
  const [title, setTitle] = useState(scenario?.title ?? "");
  const [context, setContext] = useState<Context>(scenario?.context ?? "Hogar");
  const [emotion, setEmotion] = useState<Emotion>(scenario?.emotion ?? "Alegría");
  const [story, setStory] = useState(scenario?.story ?? "");
  const [storyForSuggestions, setStoryForSuggestions] = useState("");
  const [emotionFeedback, setEmotionFeedback] = useState(scenario?.emotionFeedback ?? "");
  const [approved, setApproved] = useState(false);
  const [templateNotice, setTemplateNotice] = useState("");
  const [error, setError] = useState("");
  const [media, setMedia] = useState(scenario?.media);
  const [exercise, setExercise] = useState<CauseExercise>(
    () => scenario?.causeExercise ?? initialCauseExercise({ id: scenarioId, story, cause: scenario?.cause ?? "" }),
  );
  const updateExercise = useCallback((update: SetStateAction<CauseExercise>) => {
    setExercise(update);
    setApproved(false);
  }, []);
  const [file, setFile] = useState<File>();
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const cause = exercise.options[exercise.correctIndex].text;

  function close() {
    if (!savingRef.current) onClose();
  }

  function selectEmotion(next: Emotion) {
    setEmotion(next);
    setApproved(false);
    if (media?.kind === "clip" && !findDatasetClip(media.id, next, context)) setMedia(undefined);
  }

  function selectContext(next: Context) {
    setContext(next);
    setApproved(false);
    if (media?.kind === "clip" && !findDatasetClip(media.id, emotion, next)) setMedia(undefined);
  }

  function selectClip(id: string) {
    setFile(undefined);
    setMedia({ kind: "clip", id });
    setApproved(false);
    setError("");
  }

  function selectGif(gif: File) {
    if (!gif.size || gif.size > gifSizeLimit) {
      setError("El GIF debe tener un tamaño de hasta 20 MB.");
      return;
    }
    setFile(gif);
    setMedia(undefined);
    setApproved(false);
    setError("");
  }

  function clearMedia() {
    setMedia(undefined);
    setFile(undefined);
    setApproved(false);
    setError("");
  }

  function useClipCause(text: string) {
    setExercise(current => {
      const options: CauseExercise["options"] = [...current.options];
      const position = current.correctIndex;
      options[position] = { ...options[position], text };
      return { ...current, options };
    });
    setApproved(false);
    setError("");
  }

  async function save(status: Scenario["status"]) {
    if (savingRef.current) return;
    if (!hasScenarioContent({ title, story, cause })) {
      setError("Completa todos los campos obligatorios: título, relato y causa.");
      return;
    }
    const [first, second] = exercise.options.map(option => ({ ...option, text: option.text.trim() }));
    if (status !== "draft" && (!first.text || !second.text ||
      first.text.toLocaleLowerCase("es") === second.text.toLocaleLowerCase("es"))) {
      setError("Escribe dos opciones distintas para la pregunta del porqué.");
      return;
    }
    if (hasEmotionFeedbackClue(emotionFeedback, [first.text, second.text])) {
      setError("Quita del mensaje de la emoción las pistas sobre el porqué. Escribe solo una frase de ánimo.");
      return;
    }
    if (status === "published" && !approved) {
      setError("Confirma la revisión del contenido antes de publicarlo.");
      return;
    }

    setError("");
    savingRef.current = true;
    setSaving(true);
    let newGifId: string | undefined;
    let saved = false;
    try {
      let attachment = media;
      if (attachment?.kind === "clip" && !findDatasetClip(attachment.id, emotion, context)) attachment = undefined;
      if (file) {
        if (!(await hasGifHeader(file))) {
          setError("El archivo seleccionado no es un GIF válido.");
          return;
        }
        newGifId = crypto.randomUUID();
        await storeGif(newGifId, file);
        attachment = { kind: "gif", id: newGifId, name: file.name };
      }
      saved = onSave({
        id: scenarioId,
        title: title.trim(), context, emotion, story: story.trim(), description: story.trim(),
        explanation: scenario?.explanation ?? "", emotionFeedback: emotionFeedback.trim(), cause: cause.trim(), status,
        scene: scenario?.scene ?? contexts.indexOf(context) % 6, age: scenario?.age ?? "8–12 años",
        media: attachment, causeExercise: { options: [first, second], correctIndex: exercise.correctIndex },
      });
      const previous = scenario?.media;
      if (saved && previous?.kind === "gif" && previous.id !== attachment?.id) {
        void removeGif(previous.id).catch(() => {});
      }
    } catch {
      setError("No pudimos guardar el archivo en este navegador. Vuelve a intentarlo.");
    } finally {
      if (!saved && newGifId) void removeGif(newGifId).catch(() => {});
      savingRef.current = false;
      if (!saved) setSaving(false);
    }
  }

  function example() {
    const videoTemplate = defaultClipTemplate(emotion, context, availableClips);
    const sample = videoTemplate ?? initialScenarios.find(s => s.emotion === emotion && s.context === context);
    if (!sample) {
      setError("No hay una plantilla para esta combinación. Prueba otra emoción o escribe tu propia historia.");
      return;
    }
    setTitle(sample.title);
    setStory(sample.story);
    const clip = "media" in sample && sample.media?.kind === "clip" ? sample.media.id : undefined;
    const clipId = videoTemplate?.clipId ?? (clip && availableClips.includes(clip) ? clip : undefined);
    const causeExercise = "causeExercise" in sample ? sample.causeExercise : undefined;
    setExercise(causeExercise ?? initialCauseExercise({ id: scenarioId, story: sample.story, cause: sample.cause }));
    setEmotionFeedback("emotionFeedback" in sample ? sample.emotionFeedback ?? "" : "");
    if (clipId) selectClip(clipId);
    setTemplateNotice(clipId ? "Plantilla y clip cargados." : "Plantilla cargada. No hay un clip para esta combinación.");
    setApproved(false);
    setError("");
  }

  return <Modal title={scenario ? "Revisar escenario" : "Crear un nuevo escenario"} onClose={close} wide>
    <form onSubmit={event => {
      event.preventDefault();
      const action = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
      void save((action?.value || "draft") as Scenario["status"]);
    }} onChange={() => setApproved(false)}>
      <div className="editor-layout">
        <aside className="editor-assistant">
          <h3>Datos del escenario</h3>
          <label>Contexto<select disabled={saving} value={context} onChange={event => selectContext(event.target.value as Context)}>
            {contexts.map(item => <option key={item}>{item}</option>)}
          </select></label>
          <label>Emoción<select disabled={saving} value={emotion} onChange={event => selectEmotion(event.target.value as Emotion)}>
            {emotions.map(item => <option key={item}>{item}</option>)}
          </select></label>
          <div className="info-box"><Icon name="shield" size={20}/><p>Un borrador siempre necesita tu revisión antes de publicarse.</p></div>
        </aside>
        <div className="editor-fields">
          <ScenarioMediaPicker emotion={emotion} context={context} available={availableClips} media={media} file={file}
            choosing={saving} onClip={selectClip} onGif={selectGif} onClear={clearMedia} onContext={selectContext}
            onCause={useClipCause}/>
          <div className="editor-template">
            <button type="button" disabled={saving} className="button secondary" onClick={example}>
              <Icon name="sparkles" size={17}/>Usar plantilla
            </button>
            <p className="small">Plantillas locales editables, sin generación con IA.</p>
          </div>
          {templateNotice && <div className="inline-notice" role="status">{templateNotice}</div>}
          <label>Título del escenario<input required disabled={saving} maxLength={90} value={title} onChange={event => setTitle(event.target.value)} placeholder="Por ejemplo: Un lugar en el juego"/></label>
          <label>¿Qué ocurre en la historia?<textarea required disabled={saving} maxLength={700} rows={4} value={story} onChange={event => setStory(event.target.value)}
            onBlur={event => setStoryForSuggestions(event.currentTarget.value.trim())}
            placeholder="Describe una situación cotidiana con frases breves."/></label>
          <label>Mensaje al acertar la emoción
            <input disabled={saving} maxLength={emotionFeedbackLimit} value={emotionFeedback}
              onChange={event => setEmotionFeedback(event.target.value)} placeholder="¡Bien hecho!"/>
            <small>Escribe una frase corta de ánimo. Evita contar lo que pasó en la historia.</small>
          </label>
          <CauseEditor id={scenarioId} story={storyForSuggestions} exercise={exercise}
            disabled={saving} onChange={updateExercise}/>
          <label className="approval-check" onChange={event => event.stopPropagation()}>
            <input type="checkbox" disabled={saving} checked={approved} onChange={event => setApproved(event.target.checked)}/>
            <span>He revisado la historia y sus respuestas. Es adecuada para la práctica acompañada.</span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
      </div>
      <div className="modal-actions">
        <button type="button" disabled={saving} className="text-button" onClick={close}>Cancelar</button>
        <button type="submit" disabled={saving} value="draft" className="button secondary">Guardar borrador</button>
        <button type="submit" disabled={saving} value="review" className="button secondary">Enviar a revisión</button>
        <button type="submit" disabled={saving} value="published" className="button primary"><Icon name="check" size={17}/>Aprobar y publicar</button>
      </div>
    </form>
  </Modal>;
}
