import Icon from "./app-icon";
import EmotionFace from "./emotion-face";
import { emotions } from "../lib/scenarios";
import { sessionCounts, type PracticeSession } from "../lib/sessions";

export default function SessionSummary({ session, showHeading = true }: { session: PracticeSession; showHeading?: boolean }) {
  const counts = sessionCounts(session);
  return <section className="panel session-summary" aria-label={showHeading ? "Resumen de la sesión" : undefined}>
    {showHeading && <h2>Resumen de la sesión</h2>}
    <dl className="session-summary-counts" aria-label="Estado de las historias">
      <div><dt><Icon name="check" size={17}/>Completadas</dt><dd>{counts.completed} de {session.scenarioIds.length}</dd></div>
      <div><dt><Icon name="clock" size={17}/>Pendientes</dt><dd>{counts.pending}</dd></div>
      <div><dt><Icon name="book" size={17}/>No disponibles</dt><dd>{counts.skipped}</dd></div>
    </dl>
    {session.endedEarly && <p className="session-summary-note">Sesión finalizada antes de completar todas las historias.</p>}
    {session.activities.length ? <ol className="summary-activity-list" aria-label="Respuestas por historia">
      {session.activities.map((activity, index) => {
        const emotion = emotions.find(item => item === activity.answer);
        const interrupted = activity.status === "interrupted";
        return <li key={activity.id} className="summary-activity">
          <div className="summary-activity-heading">
            <span className="summary-number" aria-hidden="true">{index + 1}</span>
            <h3>{activity.title}</h3>
            <span className={"status-badge " + (interrupted ? "review" : "published")}>
              <Icon name={interrupted ? "clock" : "check"} size={13}/>
              {interrupted ? "Interrumpida" : "Completada"}
            </span>
          </div>
          <dl className="summary-answers">
            <div><dt>Emoción elegida</dt><dd>{emotion ? <span className={"summary-emotion emotion-" + emotion}>
              <EmotionFace emotion={emotion} size={21}/>{emotion}
            </span> : activity.answer || "Sin respuesta"}</dd></div>
            <div><dt>Causa elegida</dt><dd>{activity.cause || "Sin respuesta"}</dd></div>
          </dl>
        </li>;
      })}
    </ol> : <p className="session-summary-note">Aún no hay respuestas registradas.</p>}
  </section>;
}
