import type { Scenario } from "./scenarios";

const pictogram = {
  blocks: 4935, knockDown: 36381,
  friends: 2255, play: 6537, goodbye: 21793,
  teddy: 4945, search: 6947,
  noise: 36165, listen: 6572, draw: 8088,
  cook: 2342, cookie: 8312, flour: 8600, share: 15361, eat: 6456,
  rain: 7148, home: 6964, park: 2859, walk: 6044, slide: 4759,
  teacher: 2456, clap: 4563, paint: 2348,
  library: 6063, read: 7141, question: 9847,
  wait: 8109, swing: 4608,
  grandmother: 2243, storybook: 2364,
  plant: 3143, wilt: 7153, water: 2816,
  thunder: 11389, sleep: 2369,
  snack: 37841, fall: 6067,
  puzzle: 26403, fit: 8102, no: 5526,
  dog: 7202, bark: 7139,
  goal: 6007, football: 16743, score: 6147, win: 19531, lose: 19533,
  bike: 6935, bubbles: 8389, blow: 7258, videogame: 37464,
  train: 2603, dentist: 2733,
  baseball: 10165, bat: 8501,
  write: 2380, paper: 8349, crumple: 3254, finish: 5358,
  gift: 25381, openGift: 37218, closedBox: 37948, birthday: 25488,
  phone: 2586, call: 32669,
  lemon: 3022, broccoli: 23853, sour: 4552,
  balloon: 2408, pop: 7206,
  iceCream: 35209, spill: 5982, help: 4570,
  doubt: 11696, look: 6564,
} as const;

type SymbolName = keyof typeof pictogram;
type ChoiceRule = {
  cause: RegExp;
  setting?: RegExp;
  correct: SymbolName[];
};

const rules: ChoiceRule[] = [
  { cause: /\b(?:ca(?:yo|e|ida)|derrib\w*|romp\w*|desarm\w*)\b/, setting: /\b(?:torre|bloques)\b/, correct: ["knockDown"] },
  { cause: /\b(?:invita\w*|llam\w*)\b/, setting: /\b(?:amig\w*|jug\w*|patio)\b/, correct: ["call", "play"] },
  { cause: /\b(?:bus\w*|no encuentra|no encontro|no hall\w*|perdi\w*|extravi\w*)\b/, setting: /\b(?:peluche|osito)\b/, correct: ["search", "teddy"] },
  { cause: /\b(?:trueno\w*|tron\w*|ruido\w*|sonido\w*)\b/, setting: /\b(?:trueno\w*|tormenta|relampago\w*)\b/, correct: ["listen", "thunder"] },
  { cause: /\b(?:ruido\w*|sonido\w*|estruendo\w*|bandeja)\b/, correct: ["listen", "noise"] },
  { cause: /\bharina\b/, correct: ["flour"] },
  { cause: /\b(?:cocin\w*|horne\w*|galleta\w*|compart\w*)\b/, setting: /\b(?:cocin\w*|horne\w*|galleta\w*)\b/, correct: ["cook", "cookie"] },
  { cause: /\b(?:no pudo salir|qued\w* en casa|paseo|plan\w*|cancel\w*)\b/, setting: /\b(?:lluvia|llov\w*|parque)\b/, correct: ["rain", "home"] },
  { cause: /\b(?:reconoci\w*|felicit\w*|elog\w*|dibujo)\b/, setting: /\b(?:profesor\w*|maestr\w*|dibuj\w*)\b/, correct: ["draw", "clap"] },
  { cause: /\b(?:despid\w*|desped\w*|se fue|se va|partio)\b/, setting: /\b(?:tren|anden|estacion)\b/, correct: ["goodbye", "train"] },
  { cause: /\b(?:volver a casa|volv\w*|se va|se fue|desped\w*|despid\w*)\b/, setting: /\b(?:amig\w*|jug\w*|casa)\b/, correct: ["friends", "goodbye"] },
  { cause: /\b(?:conoc\w*|lugar nuevo|primera vez|no sabia)\b/, setting: /\b(?:biblioteca|libro\w*)\b/, correct: ["library", "question"] },
  { cause: /\b(?:esper\w*|turno|columpio)\b/, setting: /\bcolumpi\w*\b/, correct: ["wait", "swing"] },
  { cause: /\b(?:abuela|visit\w*|cuento)\b/, setting: /\babuela\b/, correct: ["grandmother", "storybook"] },
  { cause: /\b(?:sec\w*|marchit\w*|sin hojas)\b/, setting: /\b(?:planta|maceta|hojas)\b/, correct: ["wilt"] },
  { cause: /\b(?:amable|compart\w*|merienda|ofreci\w*)\b/, setting: /\b(?:merienda|lonchera|recreo|bocadillo)\b/, correct: ["share", "snack"] },
  { cause: /\b(?:encaj\w*|piez\w*|rompecabezas|resolv\w*)\b/, setting: /\b(?:rompecabezas|puzle|puzzle)\b/, correct: ["no", "fit", "puzzle"] },
  { cause: /\bladr\w*\b/, correct: ["dog", "bark"] },
  { cause: /\b(?:jug\w*|acarici\w*)\b/, setting: /\bperr\w*\b/, correct: ["dog", "play"] },
  { cause: /\b(?:perd\w*|derrota)\b/, setting: /\b(?:equipo|partido|marcador)\b/, correct: ["score", "lose"] },
  { cause: /\b(?:gol|goles|anot\w*)\b/, setting: /\b(?:gol|goles|futbol|equipo|partido)\b/, correct: ["goal"] },
  { cause: /\b(?:cayo|caida|cayendo|se cae)\b/, setting: /\b(?:bicicleta|bici)\b/, correct: ["bike", "fall"] },
  { cause: /\b(?:pedal\w*|avanz\w*|aprendi\w*|consigu\w*|mont\w*)\b/, setting: /\b(?:bicicleta|bici)\b/, correct: ["bike", "clap"] },
  { cause: /\b(?:hace|hicieron|hizo|atrap\w*|sopl\w*|jug\w*)\b/, setting: /\b(?:burbuja\w*|pompa\w*)\b/, correct: ["blow", "bubbles"] },
  { cause: /\b(?:perd\w*|derrota|no le sal\w*)\b/, setting: /\b(?:videojuego\w*|computadora|consola|pantalla)\b/, correct: ["videogame", "lose"] },
  { cause: /\b(?:videojuego\w*|computadora|jugada|jueg\w*)\b/, setting: /\b(?:videojuego\w*|computadora|consola|pantalla)\b/, correct: ["videogame", "clap"] },
  { cause: /\b(?:dentista|revision|instrumento|diente\w*)\b/, setting: /\b(?:dentista|diente\w*|consulta dental)\b/, correct: ["dentist", "look"] },
  { cause: /\b(?:bate\w*|golpe\w*|fall\w*)\b/, setting: /\b(?:bate\w*|beisbol)\b/, correct: ["bat", "no"] },
  { cause: /\barrug\w*\b/, setting: /\b(?:escrib\w*|cuaderno|papel|hoja)\b/, correct: ["write", "crumple"] },
  { cause: /\b(?:tra\w*|llev\w*|aparec\w*|sorprend\w*|entreg\w*)\b/, setting: /\b(?:torta|tarta|pastel|cumpleanos)\b/, correct: ["birthday"] },
  { cause: /\b(?:caja|regalo|peluche).*(?:descubr\w*|dentro|interior|conten\w*)\b|\b(?:abr\w*|descubr\w*).*\b(?:caja|regalo|peluche)\b/, correct: ["openGift"] },
  { cause: /\b(?:acer\w*|lleg\w*|aparec\w*)\b/, setting: /\b(?:telefono|celular|movil)\b/, correct: ["call", "phone"] },
  { cause: /\b(?:probo|mord\w*|sabor|acido|agrio)\b/, setting: /\blimon\w*\b/, correct: ["lemon", "sour"] },
  { cause: /\b(?:prob\w*|sabor|bocado|com\w*)\b/, setting: /\bbrocoli\b/, correct: ["broccoli", "eat"] },
  { cause: /\b(?:explot\w*|revent\w*|pinch\w*|romp\w*)\b/, setting: /\bglobo\w*\b/, correct: ["pop"] },
  { cause: /\b(?:ca(?:yo|e)|derram\w*)\b/, setting: /\bhelad\w*\b/, correct: ["iceCream", "fall"] },
  { cause: /\bderram\w*\b/, correct: ["spill"] },
  { cause: /\b(?:ayud\w*|compart\w*)\b/, correct: ["help"] },
];

const storyTopics: [RegExp, SymbolName][] = [
  [/\b(?:torre|bloques)\b/, "blocks"], [/\b(?:peluche|osito)\b/, "teddy"],
  [/\b(?:cocina|galleta\w*)\b/, "cook"], [/\b(?:dibuj\w*|pint\w*)\b/, "draw"],
  [/\b(?:lluvia|llov\w*)\b/, "rain"], [/\bbiblioteca\b/, "library"],
  [/\bcolumpi\w*\b/, "swing"], [/\babuela\b/, "grandmother"],
  [/\b(?:planta|maceta)\b/, "plant"], [/\btrueno\w*\b/, "thunder"],
  [/\b(?:merienda|lonchera)\b/, "snack"], [/\b(?:rompecabezas|puzle)\b/, "puzzle"],
  [/\bperr\w*\b/, "dog"], [/\b(?:futbol|pelota|gol)\b/, "football"],
  [/\b(?:bicicleta|bici)\b/, "bike"], [/\bburbuja\w*\b/, "bubbles"],
  [/\b(?:computadora|videojuego\w*)\b/, "videogame"], [/\btren\b/, "train"],
  [/\bdentista\b/, "dentist"], [/\b(?:papel|hoja|cuaderno)\b/, "paper"],
  [/\bregalo\w*\b/, "gift"], [/\b(?:torta|pastel|cumpleanos)\b/, "birthday"],
  [/\b(?:telefono|celular)\b/, "phone"], [/\blimon\w*\b/, "lemon"],
  [/\bbrocoli\b/, "broccoli"], [/\bglobo\w*\b/, "balloon"], [/\bhelad\w*\b/, "iceCream"],
];

export type CauseChoice = { text: string; pictograms: number[]; image?: string };
export type CauseExercise = { options: [CauseChoice, CauseChoice]; correctIndex: 0 | 1 };
export type IllustratedAction = [text: string, ...pictures: SymbolName[]];

export function illustratedCauseExercise(correct: IllustratedAction, alternative: IllustratedAction): CauseExercise {
  const choice = ([text, ...pictures]: IllustratedAction) => ({ text, pictograms: pictures.map(picture => pictogram[picture]) });
  return { options: [choice(correct), choice(alternative)], correctIndex: 0 };
}
export type PictogramIndex = Record<string, number>;
const localSymbols: ReadonlySet<number> = new Set(Object.values(pictogram));
const stopWords = new Set("algo antes aunque bajo bien cada casi como con cual cuando donde cosa cosas cual cuales de del desde durante ella ellas ellos ellos el en entre era eran esa ese eso esta estaban este esto fue fueron hace hacer hacia hasta hay hizo hoy iban igual las les los mas mientras misma mismo mucho muy nada nos otra otro para pero poco por porque puede pudo que quien sabe sean segun sido siempre sobre solo son soy sus tal tambien tanto tenia tiene toda todo todos tras una uno unos van varias veces vez via vio ya".split(" "));

function normalize(text: string) {
  return text.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function contentWords(text: string) {
  return (normalize(text).match(/[a-z]+/g) ?? []).filter(word => word.length >= 3 && !stopWords.has(word));
}

const encouragementWords = new Set(
  "acertaste acierto alegria animo asco buen buena buenas bueno buenos correcto correcta elegiste emocion emociones enojo enhorabuena excelente fantastico felicidades felicitaciones genial gracias hecho hiciste identificaste intentaste intento logrado lograste miedo perfecto perfecta respuesta sorpresa trabajo tristeza viste visto".split(" "),
);

export function hasEmotionFeedbackClue(message: string | undefined, options: string[]) {
  if (typeof message !== "string" || !message.trim()) return false;
  const details = new Set(options.flatMap(contentWords));
  return contentWords(message).some(word => details.has(word) && !encouragementWords.has(word));
}

function lookupWord(word: string, index: PictogramIndex) {
  if (Object.hasOwn(index, word)) return index[word];
  const ending = word.match(/(aron|aban|aba|ando|ieron|ian|iendo|ado|ido|io|o|es|s)$/)?.[0];
  if (!ending || word.length <= ending.length + 2) return undefined;
  const base = word.slice(0, -ending.length);
  const endings = ending === "s" || ending === "es" ? ["", "e"]
    : ["io", "ieron", "ian", "iendo", "ido"].includes(ending) ? ["er", "ir"]
      : ["ar"];
  const form = endings.map(suffix => base + suffix).find(candidate => Object.hasOwn(index, candidate));
  return form ? index[form] : undefined;
}

function indexPictures(text: string, index: PictogramIndex) {
  const words = normalize(text).match(/[a-z]+/g) ?? [];
  const pictures = new Set<number>();
  for (let i = 0; i < words.length && pictures.size < 3; i++) {
    const word = words[i];
    if (word.length < 3 || stopWords.has(word)) continue;
    for (let length = Math.min(4, words.length - i); length > 0; length--) {
      const phrase = words.slice(i, i + length).join(" ");
      const id = length === 1 ? lookupWord(word, index) : Object.hasOwn(index, phrase) ? index[phrase] : undefined;
      if (!id) continue;
      pictures.add(id);
      i += length - 1;
      break;
    }
  }
  return [...pictures];
}

const familiarActions: Record<string, SymbolName[]> = {
  "diego construyo una torre con mucho cuidado": ["blocks"],
  "lucia llego al patio": ["walk", "park"],
  "sofia queria abrazar a su peluche favorito": ["teddy"],
  "lo busco en su cama": ["search", "teddy"],
  "mateo dibujaba en el aula": ["draw"],
  "el le dijo: gracias por ayudarme": ["help"],
  "tomas queria ir al parque": ["park"],
  "valeria termino un dibujo": ["draw", "finish"],
  "pedro jugo con su amigo toda la tarde": ["friends", "play"],
  "se acerco a su mama": ["home", "help"],
  "luis queria usar el columpio": ["play", "swing"],
  "otro nino acababa de subir": ["swing"],
  "trajo un cuento para que lo leyeran juntas en el sofa": ["storybook", "read"],
  "nicolas regaba la planta del salon cada semana": ["water", "plant"],
  "maria estaba en su cama": ["sleep"],
  "llamo a su papa para que la acompanara": ["call", "help"],
  "a andres se le olvido su merienda": ["snack", "no"],
  "se sentaron juntos": ["friends"],
  "camila intento poner una pieza varias veces": ["puzzle"],
  "bruno caminaba con su mama": ["walk"],
  "los ninos cocinan con su mama": ["cook"],
  "sara dibujo en el patio": ["draw", "park"],
  "los ninos juegan al futbol": ["football"],
  "su familia lo acompana": ["friends"],
  "su familia se acerca a el en el parque": ["friends", "park"],
  "dos amigos miran la pantalla": ["friends", "look"],
  "dos personas miran el marcador": ["look", "score"],
  "dos personas esperan el tren": ["wait", "train"],
  "la nina se sienta en la silla": ["wait"],
  "la persona apoya las manos en la mesa": ["look"],
  "el jugador levanta el bate": ["baseball", "bat"],
  "una persona mira la computadora": ["look", "videogame"],
  "la persona toma una hoja": ["paper"],
  "una nina desata la cinta": ["gift"],
  "la nina mira a su hermano": ["look", "friends"],
  "la mujer quita la cinta": ["gift"],
  "la familia se reune": ["friends"],
  "una mujer mira el telefono": ["look", "phone"],
  "dos ninos sostienen un trozo de fruta": ["friends", "lemon"],
  "el nino estira las manos": ["help"],
  "una nina sostiene una rodaja de limon": ["lemon"],
};

function storyAlternative(story: string, reason: string, answerImages: number[], index?: PictogramIndex, rule?: ChoiceRule): CauseChoice | undefined {
  const reasonWords = new Set(contentWords(reason));
  const clauses = story.split(/[.!?;\n]+|,\s+|\b(?:luego|después|mientras|más tarde|y se|y ella)\b/iu);
  for (const clause of clauses) {
    const text = clause.trim().replace(/^(?:y|pero|entonces)\s+/i, "");
    const normalized = normalize(text);
    if (text.length < 8 || text.length > 80 || /\b(?:porque|por eso|se sinti[oó])\b/i.test(text)) continue;
    if (reason && (reason.includes(normalized) || normalized.includes(reason.replace(/[.!?]+$/, "")))) continue;
    const familiar = familiarActions[normalized];
    const words = contentWords(text);
    if (words.length < 2) continue;
    if (!familiar && (rule?.cause.test(normalized) ||
      words.filter(word => reasonWords.has(word)).length * 2 >= words.length)) continue;
    const images = familiar ? familiar.map(symbol => pictogram[symbol]) : index ? indexPictures(text, index) : [];
    if (!images.length) continue;
    const repeatedImages = images.every(id => answerImages.includes(id));
    if (repeatedImages && (!familiar || images.length === answerImages.length)) continue;
    const label = text.charAt(0).toLocaleUpperCase("es") + text.slice(1);
    return { text: `${label}.`, pictograms: images };
  }
  return undefined;
}

export function storyCauseSuggestions(story: string, index?: PictogramIndex) {
  const first = storyAlternative(story, "", [], index);
  if (!first) return [];
  const second = storyAlternative(story, normalize(first.text), first.pictograms, index);
  return second ? [first, second] : [first];
}

export function pictogramSource(id: number) {
  return localSymbols.has(id) ? `/pictogramas/arasaac/${id}.png` : `https://static.arasaac.org/pictograms/${id}/${id}_300.png`;
}

export function expectedCause(scenario: Pick<Scenario, "cause" | "causeExercise">) {
  return scenario.causeExercise?.options[scenario.causeExercise.correctIndex]?.text ?? scenario.cause;
}

export function initialCauseExercise(scenario: Pick<Scenario, "id" | "story" | "cause">): CauseExercise {
  const blank = { text: "", pictograms: [] };
  if (!scenario.cause.trim()) return { options: [blank, { ...blank }], correctIndex: 0 };
  const { options, hasStoryAlternative } = causeChoices(scenario);
  const answer = options.find(choice => choice.text === scenario.cause) ?? { ...blank, text: scenario.cause };
  const other = hasStoryAlternative ? options.find(choice => choice.text !== scenario.cause) : undefined;
  return { options: [answer, other ?? blank], correctIndex: 0 };
}

export function causeChoices({ id, story, cause }: Pick<Scenario, "id" | "story" | "cause">, index?: PictogramIndex): {
  options: [CauseChoice, CauseChoice]; hasStoryAlternative: boolean;
} {
  const reason = normalize(cause);
  const storyText = normalize(story);
  const context = `${reason} ${storyText}`;
  const rule = rules.find(item => item.cause.test(reason) && (!item.setting || item.setting.test(context)));
  const topic = storyTopics.find(([pattern]) => pattern.test(reason))
    ?? storyTopics.find(([pattern]) => pattern.test(storyText));
  const correctSymbols: SymbolName[] = rule?.correct ?? (topic ? ["look", topic[1]] : ["look"]);
  const answerImages = !rule && index ? indexPictures(cause, index) : [];
  const contextImages = !rule && index && !answerImages.length ? indexPictures(story, index).slice(0, 2) : [];
  const correct = {
    text: cause,
    pictograms: answerImages.length ? answerImages : contextImages.length ? contextImages : correctSymbols.map(symbol => pictogram[symbol]),
  };
  const actualAction = storyAlternative(story, reason, correct.pictograms, index, rule);
  const alternative = actualAction ?? {
    text: "Quiero una pista.",
    pictograms: [pictogram.doubt],
  };
  const flip = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 2;
  return { options: flip ? [alternative, correct] : [correct, alternative], hasStoryAlternative: Boolean(actualAction) };
}
