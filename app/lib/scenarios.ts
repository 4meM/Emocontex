import type { ScenarioAttachment } from "./scenario-media";
import { illustratedCauseExercise, type CauseExercise, type IllustratedAction } from "./cause-choices";

export const emotions = ["Alegría", "Tristeza", "Enojo", "Miedo", "Sorpresa", "Asco"] as const;
export const emotionFeedbackLimit = 70;

export function emotionFeedbackMessage(value?: string) {
  const message = typeof value === "string" ? value.trim() : "";
  return message && message.length <= emotionFeedbackLimit && !/[\r\n]/.test(message) ? message : "¡Bien hecho!";
}
export type Emotion = typeof emotions[number];
export type Context = "Colegio" | "Hogar" | "Amigos" | "Comunidad";
export type Scenario = {
  id: string; title: string; context: Context; emotion: Emotion;
  description: string; story: string; explanation: string; cause: string;
  status: "published" | "review" | "draft"; scene: number; age: string;
  media?: ScenarioAttachment;
  causeExercise?: CauseExercise;
  emotionFeedback?: string;
};
export type Activity = { id: string; title: string; emotion: Emotion; answer: string; cause: string; date: string; scenarioId?: string; status?: "completed" | "interrupted" };
export const contexts: Context[] = ["Colegio", "Hogar", "Amigos", "Comunidad"];
const rows: [string, Context, Emotion, string, string, string][] = [
  ["Mi torre se cayó", "Colegio", "Enojo", "Diego construye una torre de bloques y un compañero la derriba sin querer. Una oportunidad para reconocer lo que siente.", "Diego construyó una torre con mucho cuidado. Un compañero pasó corriendo y la derribó sin querer.", "Su torre se cayó después de construirla con cuidado."],
  ["Un lugar en el juego", "Amigos", "Alegría", "Lucía llega al patio y sus amigos la invitan a jugar. Exploramos la alegría de compartir y sentirnos parte del grupo.", "Lucía llegó al patio. Sus amigos la llamaron por su nombre y la invitaron a jugar con la pelota.", "Sus amigos la invitaron a jugar."],
  ["¿Dónde está mi peluche?", "Hogar", "Tristeza", "Sofía no encuentra su peluche favorito. Acompañamos la tristeza y la posibilidad de pedir ayuda.", "Sofía quería abrazar a su peluche favorito. Lo buscó en su cama, pero no lo encontró.", "No encuentra su peluche favorito."],
  ["Un sonido inesperado", "Colegio", "Miedo", "Un ruido fuerte sorprende a Mateo en el aula. Reconocemos el miedo y buscamos un espacio tranquilo.", "Mateo dibujaba en el aula. De pronto, una bandeja cayó al suelo e hizo un ruido muy fuerte.", "Escuchó un ruido fuerte que no esperaba."],
  ["Hoy cocinamos juntos", "Hogar", "Alegría", "Preparar una receta en familia también es una forma de conectar. Una historia sobre disfrutar los pequeños momentos.", "Ana preparó galletas con su papá. Él le dijo: Gracias por ayudarme. Me gusta cocinar contigo.", "Compartió una actividad agradable con su papá."],
  ["Un cambio de planes", "Comunidad", "Enojo", "El paseo al parque tendrá que esperar por la lluvia. Practicamos comprender lo que sentimos ante un cambio.", "Tomás quería ir al parque. Empezó a llover y su mamá le explicó que hoy tendrían que quedarse en casa.", "El paseo que esperaba tuvo que cambiar."],
  ["Mi dibujo de colores", "Colegio", "Alegría", "Valeria comparte su dibujo con su profesora y recibe palabras de reconocimiento.", "Valeria terminó un dibujo. Su profesora miró todos sus colores y le dijo que había trabajado con mucho cuidado.", "Su profesora reconoció su esfuerzo."],
  ["Mi amigo se va", "Amigos", "Tristeza", "Una despedida después de jugar nos ayuda a hablar sobre extrañar a alguien.", "Pedro jugó con su amigo toda la tarde. Ahora su amigo debe volver a casa y Pedro quería seguir jugando.", "Su amigo tiene que volver a casa."],
  ["Mi primera visita", "Comunidad", "Miedo", "Conocer un lugar nuevo puede despertar muchas emociones. Podemos pedir que nos acompañen.", "Sara llegó por primera vez a una biblioteca muy grande. No sabía dónde estaba la sala infantil y se acercó a su mamá.", "Está en un lugar que todavía no conoce."],
  ["Esperar mi turno", "Amigos", "Enojo", "Esperar para usar un juguete puede ser difícil. Identificamos lo que ocurre y cómo pedir apoyo.", "Luis quería usar el columpio. Otro niño acababa de subir y Luis tendría que esperar su turno.", "Tiene que esperar para usar el columpio."],
  ["Una tarde con la abuela", "Hogar", "Alegría", "Una visita esperada y un momento para compartir historias en familia.", "La abuela de Elena llegó a visitarla. Trajo un cuento para que lo leyeran juntas en el sofá.", "Su abuela llegó para pasar tiempo con ella."],
  ["La planta del salón", "Colegio", "Tristeza", "La planta que cuidaba el grupo se ha marchitado. Conversamos sobre cuidar y sentir.", "Nicolás regaba la planta del salón cada semana. Hoy vio que sus hojas se habían secado.", "La planta que cuidaba se secó."],
  ["Una noche de lluvia", "Hogar", "Miedo", "Un trueno durante la noche y la tranquilidad de contar con alguien cerca.", "María estaba en su cama cuando escuchó un trueno fuerte. Llamó a su papá para que la acompañara.", "Escuchó un trueno fuerte durante la noche."],
  ["Compartir la merienda", "Amigos", "Alegría", "Un gesto amable en el recreo nos invita a reconocer la alegría.", "A Andrés se le olvidó su merienda. Su amiga le ofreció compartir la suya y se sentaron juntos.", "Su amiga tuvo un gesto amable con él."],
  ["El rompecabezas", "Hogar", "Enojo", "Una pieza que no encaja nos permite practicar una pausa y pedir ayuda.", "Camila intentó poner una pieza varias veces. No encajaba y ella quería terminar su rompecabezas.", "La pieza no encaja aunque lo ha intentado."],
  ["El perro del vecino", "Comunidad", "Miedo", "Encontrarse con un perro desconocido puede dar miedo. Podemos mantener distancia y buscar compañía.", "Bruno caminaba con su mamá. Un perro grande que no conocía empezó a ladrar cerca de ellos.", "Un perro desconocido empezó a ladrar cerca."],
];
const legacyScenarios: Scenario[] = rows.map((row, index) => ({
  id: `scenario-${index + 1}`, title: row[0], context: row[1], emotion: row[2],
  description: row[3], story: row[4], cause: row[5],
  explanation: `En esta historia, ${row[2].toLowerCase()} es una posibilidad. ${row[5]} Otras personas podrían sentirse de otra manera, y podemos conversar sobre ello.`,
  status: [3, 5, 8].includes(index) ? "review" : index === 14 ? "draft" : "published",
  scene: index % 6, age: index % 3 === 0 ? "8–10 años" : "8–12 años",
}));

const illustratedScenarios: [clip: string, story: string, correct: IllustratedAction, alternative: IllustratedAction][] = [
  ["enojo-21", "Diego construyó una torre con mucho cuidado. Algunas piezas se cayeron.", ["Se cayeron los bloques.", "knockDown"], ["Diego construyó una torre con mucho cuidado.", "blocks"]],
  ["alegria-21", "Lucía llegó al patio. Sus amigos le pasaron la pelota para jugar juntos.", ["Sus amigos le pasaron la pelota.", "football", "friends"], ["Llegó al patio.", "park", "walk"]],
  ["tristeza-21", "Alex sacó otros juguetes de la cesta. Buscó su peluche favorito, pero no lo encontró.", ["No encontró su peluche.", "search", "teddy"], ["Sacó otros juguetes.", "play"]],
  ["miedo-21", "En el recreo, una niña jugaba con un globo. El globo reventó de pronto.", ["El globo reventó de pronto.", "pop"], ["Jugaba con el globo.", "balloon"]],
  ["alegria-6", "Ana miró la masa sobre la mesa. Luego cocinó con su mamá y su hermano.", ["Cocinó con su familia.", "cook", "friends"], ["Miró la masa.", "look"]],
  ["enojo-22", "Tomás se preparó para ir al parque. La lluvia mojó los juegos y el paseo se canceló.", ["La lluvia canceló el paseo.", "rain", "park"], ["Se preparó para salir.", "walk"]],
  ["alegria-22", "Un niño se puso de pie con su dibujo. Cuando lo mostró, la clase aplaudió.", ["La clase aplaudió su dibujo.", "draw", "clap"], ["Se puso de pie.", "finish"]],
  ["tristeza-22", "Dos amigos esperan juntos en el andén. Uno se despide y camina hacia el tren.", ["Su amigo se despidió.", "goodbye", "train"], ["Esperaron juntos el tren.", "wait"]],
  ["miedo-22", "Sara caminó entre los estantes. Era su primera vez en la biblioteca y no encontraba el libro que buscaba.", ["No encontraba el libro en un lugar nuevo.", "library", "search"], ["Caminó entre los estantes.", "walk"]],
  ["enojo-23", "Luis miró el tobogán. Otro niño bajó primero y Luis tuvo que esperar su turno.", ["Tuvo que esperar su turno.", "wait", "slide"], ["Miró el tobogán.", "look"]],
  ["alegria-23", "Un niño y su abuela se sentaron en el sofá. Su abuela le leyó un cuento.", ["Su abuela le leyó un cuento.", "grandmother", "read"], ["Se sentaron en el sofá.", "home"]],
  ["tristeza-23", "Nico miró una planta verde del salón. Al lado, vio que la planta que cuidaba tenía las hojas secas.", ["La planta que cuidaba se secó.", "wilt"], ["Miró una planta verde.", "look", "plant"]],
  ["miedo-23", "María se acostó en su cama. Vio un relámpago por la ventana durante la tormenta.", ["Vio un relámpago durante la tormenta.", "thunder"], ["Se acostó en su cama.", "sleep"]],
  ["alegria-24", "Andrés se sentó a la mesa. Sus amigos compartieron la merienda con él.", ["Sus amigos compartieron la merienda.", "share", "snack"], ["Se sentó a la mesa.", "wait"]],
  ["enojo-4", "Camila tomó el rompecabezas. Intentó mover las piezas, pero no pudo colocarlas.", ["Las piezas no encajaban.", "puzzle", "no"], ["Tomó el rompecabezas.", "puzzle"]],
  ["miedo-24", "Bruno caminó por la calle. El perro de un vecino ladró detrás de la reja.", ["El perro ladró al pasar.", "dog", "bark"], ["Caminó por la calle.", "walk"]],
];

export const initialScenarios: Scenario[] = legacyScenarios.map((scenario, index) => {
  const [clip, story, correct, alternative] = illustratedScenarios[index];
  return {
    ...scenario,
    story,
    description: story,
    cause: correct[0],
    causeExercise: illustratedCauseExercise(correct, alternative),
    emotionFeedback: emotionFeedbackMessage(),
    explanation: "",
    media: { kind: "clip", id: clip },
  };
});

const previousExamples = new Map(legacyScenarios.map((scenario, index) => [scenario.id, {
  previous: scenario,
  current: initialScenarios[index],
}]));

export function upgradeScenarioExamples(scenarios: Scenario[]) {
  return scenarios.map(scenario => {
    const example = previousExamples.get(scenario.id);
    if (!example || scenario.media || scenario.causeExercise || scenario.emotionFeedback !== undefined) return scenario;
    const fields = Object.keys(example.previous) as (keyof Scenario)[];
    return fields.every(field => scenario[field] === example.previous[field]) ? example.current : scenario;
  });
}
