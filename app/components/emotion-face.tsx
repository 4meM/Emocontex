import type { Emotion } from "../lib/scenarios";

const mouths: Record<Emotion, string> = {
  Alegría: "M23 37q9 12 18 0",
  Tristeza: "M24 42q8-10 16 0",
  Enojo: "M24 40h16",
  Miedo: "M24 40q8-8 16 0q-8 7-16 0Z",
  Sorpresa: "M27 40a5 6 0 1 0 10 0a5 6 0 1 0-10 0",
  Asco: "M24 40q4-5 8 0t8 0",
};
const brows: Partial<Record<Emotion, string>> = {
  Enojo: "m21 21 8 3 m6 0 8-3",
  Miedo: "m21 24 8-4 m6 0 8 4",
  Sorpresa: "M21 21q4-4 8 0m6 0q4-4 8 0",
  Asco: "M22 24h7m6 0 7 1m-13 9 2-2 3 2",
};

export default function EmotionFace({ emotion, size = 64 }: { emotion: Emotion; size?: number }) {
  return <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="currentColor" opacity=".15"/>
    <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" strokeWidth="2"/>
    <circle cx="25" cy="28" r="2" fill="currentColor"/>
    <circle cx="39" cy="28" r="2" fill="currentColor"/>
    <path d={mouths[emotion]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    {brows[emotion] && <path d={brows[emotion]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>}
  </svg>;
}
