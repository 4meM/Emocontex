"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo, Modal, defaults, type Preferences } from "./shared";
import NarrationSettings from "./narration-settings";
import FeedbackForm from "./feedback-form";
import { completedActivities, downloadJson, hasScenarioContent } from "../lib/evaluation";
import SessionSetup from "./session-setup";
import SessionSummary from "./session-summary";
import { sessionActivities } from "../lib/sessions";
import Icon, { type IconName } from "./app-icon";
import Scene from "./scene";
import {
  contexts,
  emotions,
  initialScenarios,
  type Context,
  type Emotion,
  type Scenario,
} from "../lib/scenarios";
import type { SessionUser } from "../lib/auth";
import type { ChildProfileDTO, PracticeSessionDTO } from "../lib/serializers";

type View = "library" | "summary" | "children" | "progress";

function Badge({ status }: { status: Scenario["status"] }) {
  return (
    <span className={`status-badge ${status}`}>
      <Icon name={status === "published" ? "check" : status === "review" ? "clock" : "edit"} size={12} />
      {status === "published" ? "Publicado" : status === "review" ? "En revisión" : "Borrador"}
    </span>
  );
}

export default function Workspace({ initialUser }: { initialUser: SessionUser }) {
  const router = useRouter();
  const [user] = useState<SessionUser>(initialUser);
  const role = user.role;

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [sessions, setSessions] = useState<PracticeSessionDTO[]>([]);
  const [childrenProfiles, setChildrenProfiles] = useState<ChildProfileDTO[]>([]);
  const [preferences, setPreferences] = useState<Preferences>({ ...defaults, ...initialUser.preferences });
  const [loadingData, setLoadingData] = useState(true);

  const [preparing, setPreparing] = useState<Scenario | null>(null);
  const [view, setView] = useState<View>("summary");
  const [context, setContext] = useState("Todos");
  const [emotion, setEmotion] = useState("Todas");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedChildFilter, setSelectedChildFilter] = useState("all");
  const [editor, setEditor] = useState<Scenario | "new" | null>(null);
  const [preview, setPreview] = useState<Scenario | null>(null);
  const [settings, setSettings] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [scenRes, sessRes, childRes] = await Promise.all([
          fetch("/api/scenarios"),
          fetch("/api/sessions"),
          fetch("/api/children"),
        ]);
        if (!active) return;

        if (scenRes.ok) {
          const data = await scenRes.json();
          if (Array.isArray(data.scenarios)) setScenarios(data.scenarios);
        }
        if (sessRes.ok) {
          const data = await sessRes.json();
          if (Array.isArray(data.sessions)) setSessions(data.sessions);
        }
        if (childRes.ok) {
          const data = await childRes.json();
          if (Array.isArray(data.children)) setChildrenProfiles(data.children);
        }
      } catch {
        if (active) setNotice("No pudimos cargar los datos del servidor. Recarga la página.");
      } finally {
        if (active) setLoadingData(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const filteredSessions =
    selectedChildFilter === "all"
      ? sessions
      : sessions.filter((s) => s.childId === selectedChildFilter);
  const activities = sessionActivities([], filteredSessions);

  const published = scenarios.filter((s) => s.status === "published");
  const reviewCount = scenarios.filter((s) => s.status === "review").length;
  const filtered = scenarios.filter(
    (s) =>
      (context === "Todos" || s.context === context) &&
      (emotion === "Todas" || s.emotion === emotion) &&
      (status === "all" || s.status === status) &&
      `${s.title} ${s.description}`.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es"))
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * 6, currentPage * 6);

  const navigate = (next: View) => {
    setView(next);
    setMobileNav(false);
    setNotice("");
  };

  async function saveScenario(scenario: Scenario, isNew: boolean) {
    try {
      const res = await fetch(isNew ? "/api/scenarios" : `/api/scenarios/${encodeURIComponent(scenario.id)}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scenario),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "No se pudo guardar el escenario.");
        return;
      }
      const saved: Scenario = data.scenario;
      setScenarios((prev) =>
        isNew ? [...prev, saved] : prev.map((item) => (item.id === saved.id ? saved : item))
      );
      setEditor(null);
      setNotice(
        saved.status === "published"
          ? "Escenario publicado y disponible para todos los usuarios."
          : "Cambios guardados en la base de datos. El escenario aún no está disponible en modo niño."
      );
    } catch {
      setNotice("Error de conexión al guardar el escenario.");
    }
  }

  async function updatePreferences(next: Preferences) {
    setPreferences(next);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        setNotice("No se pudieron guardar las preferencias en el servidor.");
      }
    } catch {
      setNotice("Error de conexión al guardar las preferencias.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function createChildProfile(alias: string, ageRange: string) {
    const res = await fetch("/api/children", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alias, ageRange }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo crear el perfil.");
    setChildrenProfiles((prev) => [data.child, ...prev]);
    setNotice(`Perfil "${data.child.alias}" creado correctamente.`);
  }

  async function deleteChildProfile(id: string) {
    const res = await fetch(`/api/children/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setChildrenProfiles((prev) => prev.filter((c) => c.id !== id));
      if (selectedChildFilter === id) setSelectedChildFilter("all");
      setNotice("Perfil eliminado.");
    }
  }

  function exportLibrary() {
    const blob = new Blob([JSON.stringify({ version: 1, mode: "demo", scenarios }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "emocontex-escenarios.json";
    link.click();
    URL.revokeObjectURL(url);
    setNotice("Biblioteca exportada en formato JSON.");
  }

  return (
    <div
      className={`app-shell ${preferences.largeText ? "large-text" : ""} ${
        preferences.reducedMotion ? "reduce-motion" : ""
      }`}
    >
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
        <Logo />
        <div className="workspace-label">ESPACIO ADULTO</div>
        <span className="user-role-pill">
          {role === "professional" ? "Profesional de Psicología" : "Familiar o cuidador"}
        </span>
        <nav aria-label="Navegación principal">
          {(
            [
              { key: "summary", name: "Resumen", icon: "grid" },
              { key: "children", name: "Acompañamiento", icon: "people" },
              { key: "library", name: "Biblioteca de escenarios", icon: "book" },
            ] as const
          )
            .filter((item) => role === "professional" || item.key !== "library")
            .map((item) => (
              <button
                key={item.key}
                className={`nav-item ${view === item.key ? "active" : ""}`}
                aria-current={view === item.key ? "page" : undefined}
                onClick={() => navigate(item.key)}
              >
                <Icon name={item.icon} />
                <span>{item.name}</span>
                {item.key === "library" && <span className="nav-count">{scenarios.length}</span>}
              </button>
            ))}
          {role === "professional" && (
            <button
              className="nav-item"
              onClick={() => {
                setEditor("new");
                setMobileNav(false);
              }}
            >
              <Icon name="sparkles" />
              <span>Crear escenario</span>
            </button>
          )}
          <button
            className={`nav-item ${view === "progress" ? "active" : ""}`}
            onClick={() => navigate("progress")}
            aria-current={view === "progress" ? "page" : undefined}
          >
            <Icon name="chart" />
            <span>Progreso y seguimiento</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setSettings(true)}>
            <Icon name="settings" />
            <span>Preferencias sensoriales</span>
          </button>
          <button
            className="nav-item"
            onClick={() => {
              setFeedback(true);
              setMobileNav(false);
            }}
          >
            <Icon name="edit" />
            <span>Compartir comentarios</span>
          </button>
          <button className="nav-item" onClick={() => setHelp(true)}>
            <Icon name="help" />
            <span>Ayuda y orientación</span>
          </button>
          <div className="professional">
            <span className="avatar">
              <Icon name="people" size={20} />
            </span>
            <div>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <button
              className="icon-button"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              onClick={handleLogout}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              aria-label="Abrir navegación"
              aria-expanded={mobileNav}
              onClick={() => setMobileNav(!mobileNav)}
            >
              <Icon name="grid" />
            </button>
            <span>Mi espacio</span>
            <Icon name="chevron" size={13} />
            <strong>
              {view === "library"
                ? "Biblioteca de escenarios"
                : view === "summary"
                  ? "Resumen"
                  : view === "children"
                    ? "Acompañamiento"
                    : "Progreso y seguimiento"}
            </strong>
          </div>
          <div className="topbar-actions">
            <span className="safe-label">
              <span />
              Conectado a base de datos
            </span>
            <span className="topbar-divider" />
            {role === "professional" && (
              <button
                className="notification-button icon-button"
                aria-label={`Ver ${reviewCount} escenarios pendientes de revisión`}
                onClick={() => {
                  navigate("library");
                  setStatus("review");
                  setContext("Todos");
                  setEmotion("Todas");
                  setSearch("");
                  setPage(1);
                }}
              >
                <Icon name="bell" />
                {reviewCount > 0 && <span className="notification-dot" />}
              </button>
            )}
            <button className="text-button" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        </header>

        <main id="main-content" className="main-content">
          {loadingData ? (
            <div className="empty-state">
              <h2>Cargando espacio de trabajo…</h2>
            </div>
          ) : view === "library" && role === "professional" ? (
            <>
              <div className="page-heading">
                <div>
                  <h1>
                    Biblioteca de escenarios<span className="heading-dot">.</span>
                  </h1>
                  <p>Crea, revisa y publica historias para las actividades.</p>
                </div>
                <button className="button primary" onClick={() => setEditor("new")}>
                  <Icon name="plus" size={18} />
                  Crear escenario
                </button>
              </div>
              <div className="overview-strip">
                <div className="overview-intro">
                  <span className="overview-icon">
                    <Icon name="book" size={22} />
                  </span>
                  <div>
                    <strong>Estado de la biblioteca</strong>
                  </div>
                </div>
                <div className="mini-stats">
                  <div>
                    <strong>{scenarios.length}</strong>
                    <span>Escenarios</span>
                  </div>
                  <span className="stat-divider" />
                  <div>
                    <strong>
                      {published.length}
                      <span className="tiny-dot green" />
                    </strong>
                    <span>Publicados</span>
                  </div>
                  <span className="stat-divider" />
                  <div>
                    <strong>
                      {reviewCount}
                      <span className="tiny-dot amber" />
                    </strong>
                    <span>En revisión</span>
                  </div>
                </div>
              </div>
              <section className="library-tools" aria-label="Filtros de escenarios">
                <div className="tools-top">
                  <div className="tabs" aria-label="Estado">
                    <button
                      className={status === "all" ? "selected" : ""}
                      aria-pressed={status === "all"}
                      onClick={() => {
                        setStatus("all");
                        setPage(1);
                      }}
                    >
                      Todos los escenarios <span>{scenarios.length}</span>
                    </button>
                    <button
                      className={status === "published" ? "selected" : ""}
                      aria-pressed={status === "published"}
                      onClick={() => {
                        setStatus("published");
                        setPage(1);
                      }}
                    >
                      Publicados
                    </button>
                    <button
                      className={status === "review" ? "selected" : ""}
                      aria-pressed={status === "review"}
                      onClick={() => {
                        setStatus("review");
                        setPage(1);
                      }}
                    >
                      En revisión <span>{reviewCount}</span>
                    </button>
                    <button
                      className={status === "draft" ? "selected" : ""}
                      aria-pressed={status === "draft"}
                      onClick={() => {
                        setStatus("draft");
                        setPage(1);
                      }}
                    >
                      Borradores
                    </button>
                  </div>
                  <label className="search-box">
                    <Icon name="search" size={17} />
                    <input
                      aria-label="Buscar escenarios"
                      placeholder="Buscar una historia…"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                    <span className="search-hint">⌕</span>
                  </label>
                </div>
                <div className="filter-row">
                  <div className="context-filters">
                    <span className="filter-label">
                      <Icon name="pin" size={15} />
                      Contexto
                    </span>
                    {["Todos", ...contexts].map((item) => (
                      <button
                        key={item}
                        className={`filter-chip ${context === item ? "chosen" : ""}`}
                        aria-pressed={context === item}
                        onClick={() => {
                          setContext(item);
                          setPage(1);
                        }}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <label className="emotion-filter">
                    <span className="emotion-filter-icon">☺</span>
                    <select
                      aria-label="Filtrar por emoción"
                      value={emotion}
                      onChange={(e) => {
                        setEmotion(e.target.value);
                        setPage(1);
                      }}
                    >
                      <option value="Todas">Todas las emociones</option>
                      {emotions.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>
              <div className="results-heading">
                <span>{filtered.length} historias para acompañar</span>
              </div>
              <section className="scenario-grid" aria-label="Escenarios disponibles">
                {visible.map((s) => (
                  <article className="scenario-card" key={s.id}>
                    <div className="card-art">
                      <Scene variant={s.scene} title={s.story} />
                      <span className="context-badge">
                        <Icon
                          name={
                            s.context === "Hogar"
                              ? "home"
                              : s.context === "Colegio"
                                ? "book"
                                : s.context === "Amigos"
                                  ? "people"
                                  : "pin"
                          }
                          size={12}
                        />
                        {s.context}
                      </span>
                      <span className="age-badge">{s.age}</span>
                    </div>
                    <div className="card-body">
                      <div className="card-status-row">
                        <span className={`emotion-badge emotion-${s.emotion}`}>
                          <span />
                          {s.emotion}
                        </span>
                        <Badge status={s.status} />
                      </div>
                      <h2>{s.title}</h2>
                      <p className="card-description">{s.description}</p>
                      <div className="card-meta">
                        <span>
                          <Icon name="book" size={13} />
                          Historia guiada
                        </span>
                        <span>
                          <Icon name="sound" size={13} />
                          Audio opcional
                        </span>
                      </div>
                      <div className="card-footer">
                        <button
                          className="text-button"
                          onClick={() => setEditor(s)}
                          aria-label={`Editar ${s.title}`}
                        >
                          <Icon name="edit" size={15} />
                          Editar
                        </button>
                        <button
                          className={`button card-action ${s.status !== "published" ? "review-action" : ""}`}
                          onClick={() => (s.status === "published" ? setPreview(s) : setEditor(s))}
                        >
                          {s.status === "published" ? (
                            <>
                              <Icon name="eye" size={15} />
                              Ver historia
                            </>
                          ) : (
                            <>
                              <Icon name="edit" size={15} />
                              Revisar {s.status === "draft" ? "borrador" : "historia"}
                            </>
                          )}
                          <Icon name="arrow" size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
              {filtered.length === 0 && (
                <div className="empty-state">
                  <Icon name="search" size={34} />
                  <h2>No encontramos esa historia</h2>
                  <p>Prueba con otra palabra o explora todos los escenarios.</p>
                  <button
                    className="button secondary"
                    onClick={() => {
                      setContext("Todos");
                      setEmotion("Todas");
                      setStatus("all");
                      setSearch("");
                      setPage(1);
                    }}
                  >
                    Limpiar filtros
                  </button>
                </div>
              )}
              <div className="pagination-row">
                <span>
                  Mostrando {filtered.length ? (currentPage - 1) * 6 + 1 : 0}–
                  {Math.min(currentPage * 6, filtered.length)} de {filtered.length} escenarios
                </span>
                <nav className="pagination" aria-label="Páginas de escenarios">
                  <button
                    aria-label="Página anterior"
                    disabled={currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    <Icon name="chevron" size={16} style={{ transform: "rotate(180deg)" }} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i}
                      aria-label={`Página ${i + 1}`}
                      aria-current={currentPage === i + 1 ? "page" : undefined}
                      className={currentPage === i + 1 ? "current" : ""}
                      onClick={() => setPage(i + 1)}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    aria-label="Página siguiente"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    <Icon name="chevron" size={16} />
                  </button>
                </nav>
              </div>
              <div className="bottom-note">
                <button className="text-button" onClick={exportLibrary}>
                  <Icon name="download" size={15} />
                  Exportar biblioteca
                </button>
              </div>
            </>
          ) : (
            <Dashboard
              role={role}
              view={view}
              sessions={filteredSessions}
              activities={activities}
              scenarios={scenarios}
              childrenProfiles={childrenProfiles}
              selectedChildFilter={selectedChildFilter}
              onSelectChildFilter={setSelectedChildFilter}
              onCreateChild={createChildProfile}
              onDeleteChild={deleteChildProfile}
              onLibrary={() =>
                role === "professional"
                  ? navigate("library")
                  : published[0] && setPreparing(published[0])
              }
              onStart={() =>
                published[0]
                  ? setPreparing(published[0])
                  : setNotice("Publica primero un escenario desde la biblioteca.")
              }
              onReview={() => {
                navigate("library");
                setStatus("review");
              }}
            />
          )}
          <div className={notice ? "notice" : ""} role="status">
            {notice}
            {notice && (
              <button className="icon-button" aria-label="Cerrar aviso" onClick={() => setNotice("")}>
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
        </main>

        <footer className="app-footer">
          <Link href="/">Conocer EMOCONTEX</Link>
          <span>
            Psicología y Computación <span className="footer-dot">·</span> Hecho con cuidado en Arequipa
          </span>
        </footer>
      </div>

      {preparing && (
        <SessionSetup
          scenarios={published}
          initial={preparing.id}
          childrenProfiles={childrenProfiles}
          onClose={() => setPreparing(null)}
          onLaunch={async (ids, childId) => {
            const res = await fetch("/api/sessions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ scenarioIds: ids, childId }),
            });
            const data = await res.json();
            if (!res.ok) {
              setNotice(data.error || "No pudimos preparar la sesión.");
              setPreparing(null);
              return;
            }
            router.push(`/practicar?session=${encodeURIComponent(data.session.id)}`);
          }}
        />
      )}

      {editor && (
        <Editor
          scenario={editor === "new" ? null : editor}
          onClose={() => setEditor(null)}
          onSave={(s) => saveScenario(s, editor === "new")}
        />
      )}

      {preview && (
        <Modal title={preview.title} onClose={() => setPreview(null)}>
          <Scene variant={preview.scene} title={preview.story} large />
          <div className="preview-copy">
            <span className={`emotion-badge emotion-${preview.emotion}`}>{preview.emotion}</span>
            <p>{preview.story}</p>
            <div className="info-box">
              <Icon name="leaf" />
              <p>Una historia, una emoción y una explicación. Puedes detener la actividad en cualquier momento.</p>
            </div>
            <button
              className="button primary full-width"
              onClick={() => {
                setPreparing(preview);
                setPreview(null);
              }}
            >
              Preparar esta historia
              <Icon name="arrow" size={18} />
            </button>
          </div>
        </Modal>
      )}

      {settings && (
        <Modal title="Un espacio a tu medida" onClose={() => setSettings(false)}>
          <p className="muted">Estas preferencias se guardan en tu cuenta.</p>
          {(
            [
              {
                key: "sound",
                label: "Audio disponible",
                detail: "La historia solo se escucha cuando se solicita.",
              },
              {
                key: "largeText",
                label: "Texto más grande",
                detail: "Aumenta el tamaño de lectura de la plataforma.",
              },
              {
                key: "reducedMotion",
                label: "Movimiento reducido",
                detail: "Mantiene las interacciones sin animaciones.",
              },
            ] as const
          ).map((item) => (
            <label className="preference-row" key={item.key}>
              <span>
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={preferences[item.key]}
                onChange={(e) => updatePreferences({ ...preferences, [item.key]: e.target.checked })}
              />
            </label>
          ))}
          {preferences.sound && <NarrationSettings preferences={preferences} onChange={updatePreferences} />}
          <button className="button primary full-width" onClick={() => setSettings(false)}>
            Guardar y continuar
            <Icon name="check" size={18} />
          </button>
        </Modal>
      )}

      {feedback && (
        <FeedbackForm
          screen={
            view === "library"
              ? "Biblioteca"
              : view === "progress"
                ? "Seguimiento"
                : view === "children"
                  ? "Acompañamiento"
                  : "Resumen"
          }
          onClose={() => setFeedback(false)}
        />
      )}

      {help && (
        <Modal title="Te acompañamos paso a paso" onClose={() => setHelp(false)}>
          <div className="help-steps">
            <div>
              <span>1</span>
              <section>
                <h3>Prepara una historia</h3>
                <p>Explora la biblioteca o crea un escenario. Revisa el texto, la emoción y su explicación.</p>
              </section>
            </div>
            <div>
              <span>2</span>
              <section>
                <h3>Revisa antes de publicar</h3>
                <p>Los borradores no aparecen en el modo niño. La aprobación requiere la revisión de un profesional.</p>
              </section>
            </div>
            <div>
              <span>3</span>
              <section>
                <h3>Acompaña a su ritmo</h3>
                <p>Abre una historia publicada y acompaña la actividad. El audio es opcional y siempre puedes hacer una pausa.</p>
              </section>
            </div>
          </div>
          <div className="info-box">
            <Icon name="shield" />
            <p>
              Los registros se guardan en la base de datos del servidor asociados a tu cuenta. La narración puede usar servicios de voz en línea del navegador. No ingreses datos personales de niños: usa alias o códigos en los perfiles. Las historias requieren revisión profesional; publicarlas no constituye una validación clínica.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Dashboard({
  role,
  view,
  sessions,
  activities,
  scenarios,
  childrenProfiles,
  selectedChildFilter,
  onSelectChildFilter,
  onCreateChild,
  onDeleteChild,
  onLibrary,
  onStart,
  onReview,
}: {
  role: "professional" | "caregiver";
  view: View;
  sessions: PracticeSessionDTO[];
  activities: ReturnType<typeof sessionActivities>;
  scenarios: Scenario[];
  childrenProfiles: ChildProfileDTO[];
  selectedChildFilter: string;
  onSelectChildFilter: (id: string) => void;
  onCreateChild: (alias: string, ageRange: string) => Promise<void>;
  onDeleteChild: (id: string) => Promise<void>;
  onLibrary: () => void;
  onStart: () => void;
  onReview: () => void;
}) {
  const completed = completedActivities(activities);
  const [exportError, setExportError] = useState("");
  const [newAlias, setNewAlias] = useState("");
  const [newAgeRange, setNewAgeRange] = useState("8–12 años");
  const [childError, setChildError] = useState("");

  async function handleAddChild(e: React.FormEvent) {
    e.preventDefault();
    setChildError("");
    try {
      await onCreateChild(newAlias, newAgeRange);
      setNewAlias("");
    } catch (err) {
      setChildError(err instanceof Error ? err.message : "No se pudo crear el perfil.");
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>
            {view === "summary"
              ? "Resumen de actividades"
              : view === "children"
                ? "Preparar el acompañamiento"
                : "Seguimiento de actividades"}
          </h1>
          <p>
            {view === "children"
              ? "Gestiona alias de acompañamiento y revisa los apoyos antes de abrir el espacio infantil."
              : "Registros guardados en tu cuenta."}
          </p>
        </div>
        <button className="button primary" onClick={onStart}>
          Preparar una sesión
          <Icon name="arrow" size={18} />
        </button>
      </div>

      {view === "children" ? (
        <>
          <section className="panel accompaniment-panel">
            <h2>Perfiles de acompañamiento (con alias)</h2>
            <p>
              Crea un alias o código (por ejemplo: <em>Participante A</em>) para organizar las sesiones sin guardar datos personales de niños.
            </p>
            <form className="child-profile-form" onSubmit={handleAddChild}>
              <label>
                Alias o código
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  value={newAlias}
                  onChange={(e) => setNewAlias(e.target.value)}
                  placeholder="Ej. Participante B"
                />
              </label>
              <label>
                Edad aproximada
                <select value={newAgeRange} onChange={(e) => setNewAgeRange(e.target.value)}>
                  <option value="8–10 años">8–10 años</option>
                  <option value="8–12 años">8–12 años</option>
                  <option value="10–12 años">10–12 años</option>
                </select>
              </label>
              <button className="button primary" type="submit">
                Añadir perfil
              </button>
            </form>
            {childError && (
              <p className="form-error" role="alert" style={{ marginTop: 8 }}>
                {childError}
              </p>
            )}
            <div className="child-profiles-grid">
              {childrenProfiles.length ? (
                childrenProfiles.map((child) => (
                  <div className="child-profile-card" key={child.id}>
                    <div>
                      <strong>{child.alias}</strong>
                      <p style={{ margin: 0, color: "var(--muted)", fontSize: 12 }}>{child.ageRange}</p>
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => onDeleteChild(child.id)}
                    >
                      Eliminar
                    </button>
                  </div>
                ))
              ) : (
                <p style={{ color: "var(--muted)" }}>Aún no has registrado perfiles de acompañamiento.</p>
              )}
            </div>
          </section>

          <section className="panel accompaniment-panel">
            <h2>Antes de la actividad</h2>
            <ol>
              <li>Selecciona historias publicadas, revisa su contenido y ordénalas.</li>
              <li>Comprueba con el profesional responsable que la situación sea adecuada.</li>
              <li>Configura el audio y el tamaño del texto en Preferencias sensoriales.</li>
              <li>Acuerda que pueden hacer una pausa o terminar cuando lo necesiten.</li>
            </ol>
          </section>
        </>
      ) : (
        <div className="dashboard-stats">
          {[
            { name: "Actividades completadas", value: completed.length, icon: "check" },
            { name: "Actividades interrumpidas", value: activities.length - completed.length, icon: "clock" },
            {
              name: "Historias disponibles",
              value: scenarios.filter((s) => s.status === "published").length,
              icon: "book",
            },
          ].map((item) => (
            <div className="dashboard-stat" key={item.name}>
              <Icon name={item.icon as IconName} size={24} />
              <strong>{item.value}</strong>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      )}

      {view === "summary" && role === "professional" && scenarios.some((s) => s.status === "review") && (
        <div className="summary-banner">
          <div>
            <h2>Contenido pendiente de revisión</h2>
            <p>
              {scenarios.filter((s) => s.status === "review").length} escenarios requieren revisión antes de publicarse.
            </p>
          </div>
          <button className="button secondary" onClick={onReview}>
            Revisar escenarios
            <Icon name="arrow" size={16} />
          </button>
        </div>
      )}

      <section className="panel">
        <div className="section-heading">
          <h2>{view === "progress" ? "Historial de actividades" : "Actividad reciente"}</h2>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {view === "progress" && childrenProfiles.length > 0 && (
              <select
                aria-label="Filtrar por perfil"
                value={selectedChildFilter}
                onChange={(e) => onSelectChildFilter(e.target.value)}
                style={{ minHeight: 40, padding: "6px 10px", borderRadius: 7, border: "1px solid var(--border)" }}
              >
                <option value="all">Todos los perfiles</option>
                {childrenProfiles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.alias}
                  </option>
                ))}
              </select>
            )}
            {view === "progress" && activities.length > 0 && (
              <button
                className="button secondary"
                onClick={() => {
                  try {
                    downloadJson("emocontex-actividades.json", { version: 2, activities, sessions });
                    setExportError("");
                  } catch {
                    setExportError("No se pudo exportar el seguimiento. Vuelve a intentarlo.");
                  }
                }}
              >
                Exportar seguimiento
              </button>
            )}
          </div>
        </div>
        {view === "progress" && completed.length > 0 && (
          <div className="emotion-progress" aria-label="Actividades completadas por emoción de la historia">
            {emotions.map((item) => {
              const count = completed.filter((a) => a.emotion === item).length;
              return (
                <div key={item}>
                  <span className={`emotion-badge emotion-${item}`}>{item}</span>
                  <div className="progress-track">
                    <div style={{ width: `${(count / completed.length) * 100}%` }} />
                  </div>
                  <span>{count} actividades</span>
                </div>
              );
            })}
          </div>
        )}
        {activities.length ? (
          <div className="activity-list">
            {[...activities]
              .reverse()
              .slice(0, view === "progress" ? undefined : 3)
              .map((a) => (
                <article key={a.id}>
                  <span className="activity-check">
                    <Icon name={a.status === "interrupted" ? "clock" : "check"} />
                  </span>
                  <div>
                    <strong>{a.title}</strong>
                    <p>
                      Respuesta: {a.answer || "Sin respuesta"} · {new Date(a.date).toLocaleDateString("es-PE")}
                    </p>
                    <p>Causa elegida: {a.cause || "Sin respuesta"}</p>
                  </div>
                  <span className={`status-badge ${a.status === "interrupted" ? "review" : "published"}`}>
                    {a.status === "interrupted" ? "Interrumpida" : "Completada"}
                  </span>
                </article>
              ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Aún no hay actividades registradas</h3>
            <p>Prepara una sesión para explorar historias y consultar las respuestas aquí.</p>
            <button className="button secondary" onClick={onLibrary}>
              {role === "professional" ? "Explorar la biblioteca" : "Elegir una historia"}
              <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
        <p role="status">{exportError}</p>
      </section>

      {sessions.length > 0 && (
        <section className="panel">
          <h2>Sesiones</h2>
          {[...sessions]
            .reverse()
            .slice(0, view === "progress" ? undefined : 3)
            .map((session) => (
              <details className="session-history" key={session.id}>
                <summary>
                  {session.startedAt ? new Date(session.startedAt).toLocaleDateString("es-PE") : "Sesión anterior"}
                  {session.childAlias ? ` · ${session.childAlias}` : ""} · {session.scenarioIds.length} historias ·{" "}
                  {session.phase === "handoff" ? "Finalizada" : "En curso"}
                </summary>
                <SessionSummary session={session} />
                {session.phase !== "handoff" && (
                  <Link className="button secondary" href={`/practicar?session=${encodeURIComponent(session.id)}`}>
                    Retomar sesión
                  </Link>
                )}
              </details>
            ))}
        </section>
      )}

      {view === "progress" && (
        <details className="evaluation-disclosure">
          <summary>Cómo interpretar estos registros</summary>
          <p>
            Los recuentos describen el uso, no aciertos ni resultados clínicos. La emoción corresponde a la historia; la respuesta recoge lo que se seleccionó. Las actividades interrumpidas se muestran por separado. Estos datos no son una evaluación diagnóstica.
          </p>
        </details>
      )}
    </>
  );
}

function Editor({
  scenario,
  onClose,
  onSave,
}: {
  scenario: Scenario | null;
  onClose: () => void;
  onSave: (s: Scenario) => void;
}) {
  const [title, setTitle] = useState(scenario?.title ?? "");
  const [context, setContext] = useState<Context>(scenario?.context ?? "Colegio");
  const [emotion, setEmotion] = useState<Emotion>(scenario?.emotion ?? "Alegría");
  const [story, setStory] = useState(scenario?.story ?? "");
  const [explanation, setExplanation] = useState(scenario?.explanation ?? "");
  const [cause, setCause] = useState(scenario?.cause ?? "");
  const [approved, setApproved] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState("");

  function save(status: Scenario["status"]) {
    if (!hasScenarioContent({ title, story, cause, explanation })) {
      setError("Completa todos los campos con contenido antes de guardar.");
      return;
    }
    if (status === "published" && !approved) {
      setError("Confirma la revisión del contenido antes de publicarlo.");
      return;
    }
    onSave({
      id: scenario?.id ?? crypto.randomUUID(),
      title: title.trim(),
      context,
      emotion,
      story: story.trim(),
      description: story.trim(),
      explanation: explanation.trim(),
      cause: cause.trim(),
      status,
      scene: scenario?.scene ?? contexts.indexOf(context) % 6,
      age: scenario?.age ?? "8–12 años",
    });
  }

  function example() {
    const sample = initialScenarios.find((s) => s.emotion === emotion && s.context === context);
    if (!sample) {
      setError("No hay una plantilla para esta combinación. Prueba otra emoción o escribe tu propia historia.");
      return;
    }
    setTitle(sample.title);
    setStory(sample.story);
    setExplanation(sample.explanation);
    setCause(sample.cause);
    setGenerated(true);
    setApproved(false);
    setError("");
  }

  return (
    <Modal title={scenario ? "Revisar escenario" : "Crear un nuevo escenario"} onClose={onClose} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const action = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
          save((action?.value || "draft") as Scenario["status"]);
        }}
        onChange={() => setApproved(false)}
      >
        <div className="editor-layout">
          <aside className="editor-assistant">
            <span className="assistant-icon">
              <Icon name="sparkles" size={24} />
            </span>
            <h3>Plantillas de historias</h3>
            <p>Define el contexto y la emoción que quieres explorar.</p>
            <label>
              Contexto
              <select value={context} onChange={(e) => setContext(e.target.value as Context)}>
                {contexts.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Emoción
              <select value={emotion} onChange={(e) => setEmotion(e.target.value as Emotion)}>
                {emotions.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <button type="button" className="button secondary full-width" onClick={example}>
              <Icon name="sparkles" size={17} />
              Usar plantilla
            </button>
            <p className="small">Plantillas locales editables, sin generación con IA.</p>
            <div className="info-box">
              <Icon name="shield" size={20} />
              <p>Un borrador siempre necesita tu revisión antes de publicarse.</p>
            </div>
          </aside>
          <div className="editor-fields">
            {generated && (
              <div className="inline-notice" role="status">
                Plantilla cargada. Adapta el contenido antes de continuar.
              </div>
            )}
            <label>
              Título del escenario
              <input
                required
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Por ejemplo: Un lugar en el juego"
              />
            </label>
            <label>
              ¿Qué ocurre en la historia?
              <textarea
                required
                maxLength={700}
                rows={4}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Describe una situación cotidiana con frases breves."
              />
            </label>
            <label>
              ¿Por qué podría sentirse así?
              <textarea
                required
                maxLength={300}
                rows={2}
                value={cause}
                onChange={(e) => setCause(e.target.value)}
                placeholder="Describe la pista del contexto que explica la emoción."
              />
            </label>
            <label>
              Explicación para acompañar
              <textarea
                required
                maxLength={700}
                rows={3}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Valida la emoción y explica su relación con la historia."
              />
            </label>
            <label className="approval-check" onChange={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => setApproved(e.target.checked)}
              />
              <span>
                He revisado la historia, la causa y la explicación. Es adecuada para la práctica acompañada.
              </span>
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="text-button" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" value="draft" className="button secondary">
            Guardar borrador
          </button>
          <button type="submit" value="review" className="button secondary">
            Enviar a revisión
          </button>
          <button type="submit" value="published" className="button primary">
            <Icon name="check" size={17} />
            Aprobar y publicar
          </button>
        </div>
      </form>
    </Modal>
  );
}
