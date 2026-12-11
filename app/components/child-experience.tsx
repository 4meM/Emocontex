"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useNarration } from "./use-narration";
import Icon from "./app-icon";
import EmotionFace from "./emotion-face";
import ScenarioVisual from "./scenario-visual";
import CauseChoices from "./cause-choices";
import { Logo, Modal, type Preferences } from "./shared";
import { hasEmotionFeedbackClue } from "../lib/cause-choices";
import type { StoryProgress } from "../lib/sessions";
import { emotionFeedbackMessage, emotions, type Emotion, type Scenario } from "../lib/scenarios";

const motionQuery = "(prefers-reduced-motion: reduce)";
const motionPreference = () => window.matchMedia(motionQuery).matches;
function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const confettiColors = ["#75b59f", "#e8a649", "#e8a6b7", "#92a0e1", "#d1b85c", "#57a987"];
const confettiPieces = Array.from({ length: 36 }, (_, index) => {
  const range = index / 35;
  return {
    "--confetti-color": confettiColors[index % confettiColors.length],
    "--confetti-x": (range * 112 - 56) + "vw",
    "--confetti-up": -(13 + (index % 7) * 5) + "vh",
    "--confetti-fall": (32 + (index % 9) * 3) + "vh",
    "--confetti-spin": (180 + (index % 8) * 70) * (index % 2 ? 1 : -1) + "deg",
    "--confetti-delay": (index % 6) * 16 + "ms",
  } as CSSProperties;
});

function EmotionConfetti() {
  return <div className="emotion-confetti" aria-hidden="true">
    {confettiPieces.map((piece, index) => <span key={index} style={piece}/>)}
  </div>;
}

export default function ChildExperience({ scenario, preferences, progress, position, total, onChange, onComplete, onInterrupt }: {
  scenario: Scenario; preferences: Preferences; progress: StoryProgress; position: number; total: number;
  onChange: (progress: StoryProgress) => void; onComplete: () => void; onInterrupt: () => void;
}) {
  const { step, answer, cause } = progress;
  const causeOptions = scenario.causeExercise?.options.map(option => option.text) ?? [scenario.cause];
  const feedbackHasClue = hasEmotionFeedbackClue(scenario.emotionFeedback, causeOptions);
  const emotionMessage = emotionFeedbackMessage(feedbackHasClue ? undefined : scenario.emotionFeedback);
  const outcome = answer ? (answer === scenario.emotion ? "correct" : "retry") : undefined;
  const [animatedAnswer, setAnimatedAnswer] = useState<Emotion>();
  const [paused, setPaused] = useState(false);
  const systemReducedMotion = useSyncExternalStore(subscribeToMotion, motionPreference, () => false);
  const reducedMotion = preferences.reducedMotion || systemReducedMotion;
  const narration = useNarration();
  const { speaking } = narration;
  const heading = useRef<HTMLHeadingElement>(null);
  const screen = useRef<HTMLElement>(null);
  const retryEffect = step === 1 && outcome === "retry" && animatedAnswer === answer && !reducedMotion && !paused;

  useEffect(() => { heading.current?.focus(); }, [step]);

  useEffect(() => {
    if (!retryEffect || !screen.current) return;
    const shake = screen.current.animate([
      { transform: "translateX(0)" },
      { transform: "translateX(-5px)", offset: 0.22 },
      { transform: "translateX(4px)", offset: 0.46 },
      { transform: "translateX(-2px)", offset: 0.7 },
      { transform: "translateX(0)" },
    ], { duration: 340, easing: "ease-out" });
    return () => shake.cancel();
  }, [answer, retryEffect]);

  function setStep(next: number) {
    setAnimatedAnswer(undefined);
    onChange({ ...progress, step: next });
  }

  function chooseEmotion(emotion: Emotion) {
    if (emotion === answer) return;
    setAnimatedAnswer(emotion);
    onChange({ ...progress, answer: emotion });
  }

  function listen() {
    if (speaking) narration.stop();
    else narration.speak(scenario.story, preferences);
  }

  function pause() {
    narration.stop();
    setPaused(true);
  }

  return <div className={"child-app" + (preferences.largeText ? " large-text" : "") + (reducedMotion ? " reduce-motion" : "")}>
    <a className="skip-link" href="#child-content">Saltar al contenido</a>
    <header className="child-header">
      <Logo/>
      <button className="button secondary" onClick={pause}>Hacer una pausa</button>
    </header>
    <main ref={screen} className="child-main" id="child-content">
      <p className="session-position">Historia {position} de {total}</p>
      <nav className="child-steps" aria-label="Pasos de la actividad">
        {["La historia", "La emoción", "El porqué"].map((label, index) => <span className={step >= index ? "active" : ""}
          key={label} aria-current={step === index ? "step" : undefined}>
          <b>{step > index ? <Icon name="check" size={15}/> : index + 1}</b>{label}
        </span>)}
      </nav>
      <div className="child-title">
        <h1 ref={heading} tabIndex={-1}>{step === 0 ? scenario.title : step === 1 ? "¿Cómo podría sentirse?" : "¿Por qué podría sentirse así?"}</h1>
      </div>
      <div className={"child-content" + (step === 0 ? " story-only" : "")}>
        <section className="child-story">
          <ScenarioVisual scenario={scenario} paused={paused} repeat reducedMotion={reducedMotion}/>
          <p>{scenario.story}</p>
          {preferences.sound && <button className="button secondary" onClick={listen}>
            <Icon name="sound" size={19}/>{speaking ? "Detener audio" : "Escuchar la historia"}
          </button>}
        </section>
        {step === 1 && <section className="child-answers" aria-label="Elige una emoción">
          <div className="emotion-choices">{emotions.map(item => {
            const selected = answer === item;
            return <button key={item} className={"emotion-choice emotion-" + item}
              data-result={selected ? outcome : undefined} data-animate={selected && animatedAnswer === item ? "" : undefined}
              aria-pressed={selected} onClick={() => chooseEmotion(item)}>
              <EmotionFace emotion={item}/>
              <strong>{item}</strong>
              {selected && <span className="emotion-result-icon"><Icon name={outcome === "correct" ? "check" : "retry"} size={17}/></span>}
            </button>;
          })}</div>
          <div className="child-feedback emotion-feedback" data-result={outcome} role="status">
            {outcome && <><span className="emotion-message-icon"><Icon name={outcome === "correct" ? "sparkles" : "retry"} size={23}/></span>
              <p>{outcome === "correct" ? emotionMessage : "Prueba otra vez."}</p></>}
          </div>
          {outcome === "correct" && animatedAnswer === answer && !reducedMotion && <EmotionConfetti/>}
        </section>}
        {step === 2 && <CauseChoices scenario={scenario} selected={cause} onSelect={choice => onChange({ ...progress, cause: choice })}/>}
      </div>
      <div className="child-bottom">
        <button className="text-button" onClick={() => { if (step) { narration.stop(); setStep(step - 1); } else pause(); }}>
          <Icon name="arrow" style={{ transform: "rotate(180deg)" }} size={17}/>
          {step ? "Volver" : "Salir de la actividad"}
        </button>
        <button className="button primary" disabled={(step === 1 && !answer) || (step === 2 && !cause)}
          onClick={() => { narration.stop(); if (step === 2) onComplete(); else setStep(step + 1); }}>
          {step === 2 ? (position === total ? "Terminar sesión" : "Siguiente historia") : "Continuar"}<Icon name="arrow" size={20}/>
        </button>
      </div>
      <p role="status" className="audio-message">{narration.message}</p>
    </main>
    {retryEffect && <div key={answer} className="emotion-retry-screen" aria-hidden="true"/>}
    {paused && <Modal title="Podemos descansar" onClose={() => setPaused(false)}>
      <div className="pause-content">
        <span className="completion-icon"><Icon name="leaf" size={38}/></span>
        <p>Tómate el tiempo que necesites.</p>
        <button className="button primary full-width" onClick={() => setPaused(false)}>Continuar mi historia</button>
        <button className="button secondary full-width" onClick={onInterrupt}>Terminar por hoy</button>
      </div>
    </Modal>}
  </div>;
}
