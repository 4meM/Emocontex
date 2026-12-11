"use client";

import { useRef, useState } from "react";
import Icon, { type IconName } from "./app-icon";
import EmotionFace from "./emotion-face";
import { ScenarioThumbnail } from "./scenario-visual";
import { Modal } from "./shared";
import { contexts, emotions, type Context, type Emotion, type Scenario } from "../lib/scenarios";

const catalogPageSize = 6;
const contextIcons: Record<Context, IconName> = { Hogar: "home", Colegio: "book", Amigos: "people", Comunidad: "pin" };

function SessionCatalog({ scenarios, selected, onToggle }: {
  scenarios: Scenario[]; selected: string[]; onToggle: (id: string) => void;
}) {
  const [filter, setFilter] = useState<Emotion>(() => emotions.find(emotion => scenarios.some(item => item.emotion === emotion)) ?? emotions[0]);
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<string>();
  const items = scenarios.filter(item => item.emotion === filter).sort((first, second) =>
    contexts.indexOf(first.context) - contexts.indexOf(second.context) || first.title.localeCompare(second.title, "es"));
  const totalPages = Math.max(1, Math.ceil(items.length / catalogPageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = items.slice((currentPage - 1) * catalogPageSize, currentPage * catalogPageSize);

  return <section className="session-catalog" id="session-catalog-pane" aria-labelledby="session-catalog-heading">
    <h3 id="session-catalog-heading">Escenarios</h3>
    <div className="session-emotions" role="group" aria-label="Filtrar escenarios por emoción">
      {emotions.map(emotion => <button key={emotion} type="button" className={"session-emotion emotion-" + emotion}
        aria-label={emotion} title={emotion} aria-pressed={filter === emotion}
        disabled={!scenarios.some(item => item.emotion === emotion)} onClick={() => {
          setFilter(emotion);
          setPage(1);
          setPreview(undefined);
        }}>
        <EmotionFace emotion={emotion} size={32}/>
      </button>)}
    </div>
    <div className="session-catalog-heading">
      <h4>{filter}</h4>
      {totalPages > 1 && <nav className="pagination session-pages" aria-label="Páginas de escenarios">
        <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Página anterior">
          <Icon name="chevron" size={16} style={{ transform: "rotate(180deg)" }}/>
        </button>
        <span aria-live="polite">{currentPage} / {totalPages}</span>
        <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} aria-label="Página siguiente">
          <Icon name="chevron" size={16}/>
        </button>
      </nav>}
    </div>
    <div className="session-catalog-results" key={filter + currentPage}>
      {visible.length ? <ul className="session-catalog-grid" aria-label={"Escenarios de " + filter}>
        {visible.map(scenario => {
          const included = selected.includes(scenario.id);
          const expanded = preview === scenario.id;
          const previewId = "catalog-preview-" + scenario.id;
          return <li key={scenario.id} className="session-catalog-card">
            <button type="button" className="session-catalog-art" title={included ? "Quitar de la sesión" : "Añadir a la sesión"}
              aria-label={"Seleccionar " + scenario.title} aria-pressed={included} onClick={() => onToggle(scenario.id)}>
              <ScenarioThumbnail key={scenario.media?.id} scenario={scenario}/>
              <span className="session-catalog-context" role="img" aria-label={scenario.context} title={scenario.context}>
                <Icon name={contextIcons[scenario.context]} size={17}/>
              </span>
            </button>
            <h4>{scenario.title}</h4>
            <button type="button" className="icon-button session-catalog-preview-button" title="Ver relato"
              aria-label={"Ver relato de " + scenario.title} aria-expanded={expanded}
              aria-controls={expanded ? previewId : undefined} onClick={() => setPreview(expanded ? undefined : scenario.id)}>
              <Icon name="eye" size={18}/>
            </button>
            {expanded && <p id={previewId} className="session-catalog-preview">{scenario.story}</p>}
          </li>;
        })}
      </ul> : <p className="session-empty">No hay escenarios publicados para esta emoción.</p>}
    </div>
  </section>;
}

export default function SessionSetup({ scenarios, initial, onClose, onLaunch }: {
  scenarios: Scenario[]; initial?: string; onClose: () => void; onLaunch: (ids: string[]) => void;
}) {
  const published = scenarios.filter(scenario => scenario.status === "published");
  const [selected, setSelected] = useState<string[]>(initial && published.some(scenario => scenario.id === initial) ? [initial] : []);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [mobilePane, setMobilePane] = useState<"catalog" | "order">(selected.length ? "order" : "catalog");
  const [reviewing, setReviewing] = useState<string>();
  const orderHeading = useRef<HTMLHeadingElement>(null);

  function change(ids: string[]) {
    setSelected(ids);
    setReady(false);
    setError("");
  }

  function move(index: number, direction: number) {
    const next = [...selected];
    const adjacent = index + direction;
    [next[index], next[adjacent]] = [next[adjacent], next[index]];
    change(next);
  }

  return <Modal title="Preparar la sesión" onClose={onClose} wide className="session-modal">
    <div className="session-mobile-tabs" role="group" aria-label="Vista de preparación">
      <button type="button" className="button secondary" aria-controls="session-catalog-pane"
        aria-pressed={mobilePane === "catalog"} onClick={() => setMobilePane("catalog")}>Escenarios</button>
      <button type="button" className="button secondary" aria-controls="session-order-pane"
        aria-pressed={mobilePane === "order"} onClick={() => setMobilePane("order")}>Orden ({selected.length})</button>
    </div>
    <div className="session-layout" data-mobile-pane={mobilePane}>
      <SessionCatalog scenarios={published} selected={selected} onToggle={id => {
        if (selected.includes(id)) {
          change(selected.filter(key => key !== id));
          if (reviewing === id) setReviewing(undefined);
        } else {
          change([...selected, id]);
        }
      }}/>
      <form className="session-form session-order-pane" id="session-order-pane" onSubmit={event => {
        event.preventDefault();
        if (!selected.length || selected.some(id => !published.some(scenario => scenario.id === id))) {
          setError("Añade al menos un escenario publicado.");
          return;
        }
        if (!ready) {
          setError("Confirma que acompañarás la sesión.");
          return;
        }
        onLaunch(selected);
      }}>
        <section className="session-sequence" aria-labelledby="session-sequence-heading">
          <h3 id="session-sequence-heading" ref={orderHeading} tabIndex={-1}>Orden de la sesión</h3>
          <p className="session-hint">El niño los verá de arriba abajo, según lo acordado con el profesional.</p>
          {selected.length ? <ol className="session-selection" role="list">{selected.map((id, index) => {
            const scenario = published.find(item => item.id === id);
            const title = scenario?.title ?? "Escenario no disponible";
            const expanded = reviewing === id;
            const reviewId = "session-review-" + index;

            return <li key={id} className="session-item">
              <span className="session-index" aria-hidden="true">{index + 1}</span>
              {scenario ? <button type="button" className="session-item-title" aria-label={"Revisar " + title}
                aria-expanded={expanded} aria-controls={expanded ? reviewId : undefined}
                onClick={() => setReviewing(expanded ? undefined : id)}>
                <span className="session-item-art">
                  <ScenarioThumbnail key={scenario.media?.id} scenario={scenario}/>
                  <span className={"session-item-emotion emotion-" + scenario.emotion} title={scenario.emotion}>
                    <EmotionFace emotion={scenario.emotion} size={19}/>
                  </span>
                </span>
                <strong>{title}</strong>
              </button> : <strong>{title}</strong>}
              <div className="session-order">
                <button type="button" className="icon-button" disabled={!index} aria-label={"Subir " + title}
                  title="Mover arriba" onClick={() => move(index, -1)}>
                  <Icon name="arrow-up" size={17}/>
                </button>
                <button type="button" className="icon-button" disabled={index === selected.length - 1}
                  aria-label={"Bajar " + title} title="Mover abajo" onClick={() => move(index, 1)}>
                  <Icon name="arrow-down" size={17}/>
                </button>
                <button type="button" className="icon-button session-remove" aria-label={"Quitar " + title}
                  title="Quitar de la sesión" onClick={() => {
                    change(selected.filter(key => key !== id));
                    if (expanded) setReviewing(undefined);
                    orderHeading.current?.focus();
                  }}>
                  <Icon name="trash" size={17}/>
                </button>
              </div>
              {expanded && scenario && <div id={reviewId} className="session-review">
                <p>{scenario.story}</p>
                {scenario.explanation && <p>{scenario.explanation}</p>}
              </div>}
            </li>;
          })}</ol> : <p className="session-empty">Añade un escenario para empezar.</p>}
        </section>
        <label className="approval-check"><input type="checkbox" checked={ready}
          onChange={event => { setReady(event.target.checked); setError(""); }}/>
          <span>He revisado los escenarios y acompañaré la sesión.</span>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary full-width" type="submit">Abrir espacio infantil</button>
      </form>
    </div>
  </Modal>;
}
