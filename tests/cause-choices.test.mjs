import assert from "node:assert/strict";
import test from "node:test";
import { causeChoices, expectedCause, storyCauseSuggestions } from "../app/lib/cause-choices.ts";
import { initialScenarios, upgradeScenarioExamples } from "../app/lib/scenarios.ts";
import { findDatasetClip } from "../app/lib/scenario-media.ts";

test("all sixteen default scenarios include media and two different illustrated answers", () => {
  assert.equal(initialScenarios.length, 16);
  for (const scene of initialScenarios) {
    assert.equal(scene.media?.kind, "clip", scene.title);
    assert.ok(findDatasetClip(scene.media.id, scene.emotion, scene.context)?.gif, scene.title);
    const { options } = scene.causeExercise;
    assert.equal(options.length, 2, scene.title);
    assert.equal(expectedCause(scene), scene.cause);
    assert.notEqual(options[0].text, options[1].text, scene.title);
    assert.notDeepEqual(options[0].pictograms, options[1].pictograms, scene.title);
    assert.ok(options.every(choice => choice.pictograms.length > 0), scene.title);
    assert.equal(scene.emotionFeedback, "¡Bien hecho!");
  }
});

test("saved original defaults upgrade without replacing edits or restoring deleted scenarios", () => {
  const current = initialScenarios[0];
  const legacy = {
    ...current,
    description: "Diego construye una torre de bloques y un compañero la derriba sin querer. Una oportunidad para reconocer lo que siente.",
    story: "Diego construyó una torre con mucho cuidado. Un compañero pasó corriendo y la derribó sin querer.",
    cause: "Su torre se cayó después de construirla con cuidado.",
    explanation: "En esta historia, enojo es una posibilidad. Su torre se cayó después de construirla con cuidado. Otras personas podrían sentirse de otra manera, y podemos conversar sobre ello.",
    media: undefined, causeExercise: undefined, emotionFeedback: undefined,
  };
  const edited = { ...legacy, title: "Mi versión de la torre" };
  assert.deepEqual(upgradeScenarioExamples([legacy, edited]), [current, edited]);
  assert.deepEqual(upgradeScenarioExamples([]), []);
});

test("the professional's current text determines the images even with an attached clip", () => {
  const initial = { id: "editada", story: "En el parque se reventó su globo.", cause: "Su globo explotó." };
  const choice = causeChoices(initial).options.find(item => item.text === initial.cause);
  assert.deepEqual(choice?.pictograms, [7206]);
  assert.deepEqual(causeChoices({ ...initial, media: { kind: "clip", id: "alegria-1" } }), causeChoices(initial));

  const edited = { ...initial, story: "En el comedor probó un limón.", cause: "Mordió un limón muy ácido." };
  assert.notDeepEqual(causeChoices(edited), causeChoices(initial));
  assert.deepEqual(causeChoices(edited).options.find(item => item.text === edited.cause)?.pictograms, [3022, 4552]);
});

test("new vocabulary uses the cause and a different action from the written story", () => {
  const scenario = {
    id: "libre",
    story: "Elena recortó una estrella. Luego perdió su brújula.",
    cause: "Perdió su brújula.",
  };
  const index = { recortar: 40001, estrella: 40002, perder: 40003, brujula: 40004 };
  const { hasStoryAlternative, options } = causeChoices(scenario, index);
  assert.equal(hasStoryAlternative, true);
  assert.deepEqual(options.find(item => item.text === scenario.cause)?.pictograms, [40003, 40004]);
  assert.deepEqual(options.find(item => item.text === "Elena recortó una estrella.")?.pictograms, [40001, 40002]);
  const singleAction = causeChoices({ ...scenario, story: "Perdió su brújula." }, index);
  assert.equal(singleAction.hasStoryAlternative, false);
  assert.deepEqual(storyCauseSuggestions(scenario.story, index), [
    { text: "Elena recortó una estrella.", pictograms: [40001, 40002] },
    { text: "Perdió su brújula.", pictograms: [40003, 40004] },
  ]);
});

test("the selected answer wins even when it differs from the suggested cause", () => {
  const scenario = { id: "seleccion", story: "Sara dibujó en el patio. Un perro empezó a ladrar.", cause: "Un perro empezó a ladrar." };
  const { options, hasStoryAlternative } = causeChoices(scenario);
  assert.equal(hasStoryAlternative, true);
  const correctIndex = options.findIndex(item => item.text === "Sara dibujó en el patio.");
  assert.notEqual(correctIndex, -1);
  assert.equal(expectedCause({ ...scenario, causeExercise: { options, correctIndex } }), "Sara dibujó en el patio.");
});

test("the second card does not restate the cause in different words", () => {
  const scene = {
    id: "torre",
    story: "Diego construyó una torre con mucho cuidado. Un compañero pasó corriendo y la derribó sin querer.",
    cause: "Su torre se cayó después de construirla con cuidado.",
  };
  const index = { construir: 2713, derribar: 36381, torre: 4935, correr: 6465 };
  const choices = causeChoices(scene, index).options;
  assert.equal(choices.find(choice => choice.text !== scene.cause)?.text, "Diego construyó una torre con mucho cuidado.");
});
