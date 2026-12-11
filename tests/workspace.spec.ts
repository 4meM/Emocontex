import { test, expect, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { datasetClips } from "../app/lib/scenario-media";
import { initialScenarios } from "../app/lib/scenarios";
import AxeBuilder from "@axe-core/playwright";

const tower = { title: "Mi torre se cayó", emotion: "Enojo" };
const playground = { title: "Un lugar en el juego", emotion: "Alegría" };

async function addSessionScenarios(page: Page, ...items: { title: string; emotion: string }[]) {
  const catalog = page.getByRole("region", { name: "Escenarios", exact: true });
  for (const item of items) {
    await catalog.getByRole("button", { name: item.emotion, exact: true }).click();
    await catalog.getByRole("button", { name: "Seleccionar " + item.title, exact: true }).click();
  }
}

test("filters, searches, and paginates the library", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  await expect(page.getByRole("heading", { name: "Biblioteca de escenarios." })).toBeVisible();
  await expect(page.locator(".scenario-card")).toHaveCount(6);
  if (existsSync("public/datasets/media/enojo-21.jpg")) {
    const towerPreview = page.locator(".scenario-card").filter({ hasText: "Mi torre se cayó" }).locator(".card-art");
    await expect(towerPreview.locator("canvas")).toBeVisible();
    await expect(towerPreview.locator("canvas")).toHaveAttribute("width", "320");
    await expect(towerPreview.locator('video, img[src$=".gif"]')).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Hogar", exact: true }).click();
  await expect(page.locator(".scenario-card")).toHaveCount(5);
  await page.getByRole("combobox", { name: "Filtrar por emoción" }).selectOption("Tristeza");
  await expect(page.locator(".scenario-card")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "¿Dónde está mi peluche?" })).toBeVisible();
  await page.getByRole("textbox", { name: "Buscar escenarios" }).fill("inexistente");
  await expect(page.getByRole("heading", { name: "No encontramos esa historia" })).toBeVisible();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await page.getByRole("button", { name: "Página 3", exact: true }).click();
  await expect(page.locator(".scenario-card")).toHaveCount(4);
});

test("requires review before publication and persists changes", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  await page.getByRole("main").getByRole("button", { name: "Crear escenario", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título del escenario").fill("Una historia de prueba");
  await dialog.getByLabel("¿Qué ocurre en la historia?").fill("Ana miró por la ventana. Luego recibió una visita y sonrió.");
  await dialog.getByLabel("Texto de la opción 1").fill("Recibe una visita que esperaba.");
  await dialog.getByLabel("Texto de la opción 2").fill("Miró por la ventana.");
  await dialog.getByRole("textbox", { name: "Mensaje al acertar la emoción" }).fill("¡Vas muy bien!");
  await dialog.getByRole("button", { name: "Aprobar y publicar" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Confirma la revisión");
  await dialog.getByRole("button", { name: "Guardar borrador" }).click();
  await page.getByRole("button", { name: "Borradores", exact: true }).click();
  const draft = page.locator(".scenario-card").filter({ hasText: "Una historia de prueba" });
  await expect(draft.getByRole("button", { name: "Ver historia" })).toHaveCount(0);
  await draft.getByRole("button", { name: "Revisar borrador" }).click();
  await expect(dialog.getByRole("textbox", { name: "Mensaje al acertar la emoción" })).toHaveValue("¡Vas muy bien!");
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Aprobar y publicar" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Biblioteca de escenarios" }).click();
  await page.getByRole("textbox", { name: "Buscar escenarios" }).fill("Una historia de prueba");
  await expect(page.locator(".scenario-card")).toHaveCount(1);
  await expect(page.locator(".scenario-card").getByRole("button", { name: "Ver historia" })).toBeVisible();
});

test("child completes a non-punitive activity and progress is recorded", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  await page.locator(".scenario-card").first().getByRole("button", { name: "Ver historia" }).click();
  await page.getByRole("button", { name: "Preparar esta historia" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  if (existsSync("public/datasets/media/enojo-21.gif")) {
    const scene = page.locator(".child-story");
    await expect(scene.locator('img[src$="enojo-21.gif"]')).toBeVisible();
    await expect(scene.getByRole("button", { name: "Ver escena" })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Alegría", exact: true }).click();
  await expect(page.locator(".child-feedback")).toHaveText("Prueba otra vez.");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const causes = page.getByRole("region", { name: "Elige una causa" });
  await expect(causes.getByRole("button")).toHaveCount(2);
  await expect.poll(() => causes.locator("img").evaluateAll(images => images.length >= 2 &&
    images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await causes.getByRole("button", { name: "Diego construyó una torre con mucho cuidado.", exact: true }).click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await expect(page.getByRole("heading", { name: "Terminamos por hoy." })).toBeVisible();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  await page.getByRole("link", { name: "Volver al espacio adulto" }).click();
  await page.getByRole("button", { name: "Progreso y seguimiento" }).click();
  await expect(page.locator(".activity-list")).toContainText("Mi torre se cayó");
  await expect(page.locator(".activity-list")).toContainText("Respuesta: Alegría");
  await expect(page.locator(".activity-list")).toContainText("Diego construyó una torre con mucho cuidado.");
});

test("dialog restores keyboard focus and sensory preferences persist", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  const trigger = page.getByRole("button", { name: "Preferencias sensoriales" });
  await trigger.click();
  await page.getByRole("switch", { name: "Texto más grande" }).check();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.reload();
  await expect(page.locator(".app-shell")).toHaveClass(/large-text/);
});

test("library meets automated accessibility checks", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) }))).toEqual([]);
  await page.screenshot({ path: "/tmp/opencode/emocontex-desktop.png", fullPage: true });
});

test("library and activity reflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.screenshot({ path: "/tmp/opencode/emocontex-mobile.png", fullPage: true });
  await page.locator(".scenario-card").first().getByRole("button", { name: "Ver historia" }).click();
  await page.getByRole("button", { name: "Preparar esta historia" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.getByRole("button", { name: "Miedo", exact: true }).click();
  await expect(page.locator(".child-feedback")).toHaveText("Prueba otra vez.");
  await expect(page.locator(".emotion-retry-screen")).toHaveCount(0);
  await page.getByRole("button", { name: "Enojo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Enojo", exact: true })).toHaveAttribute("data-result", "correct");
  await expect(page.locator(".emotion-confetti")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ver escena" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeEnabled();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) }))).toEqual([]);
});


test("landing explains scope and sends adults to preparation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Comprender emociones");
  await expect(page.getByRole("button", { name: "Crear escenario" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.screenshot({ path: "/tmp/emocontex-landing.png", fullPage: true });
  await page.getByRole("link", { name: "Preparar una sesión" }).click();
  await expect(page).toHaveURL(/adultos$/);
  await page.getByRole("button", { name: "Preparar una sesión" }).click();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  const setup = page.getByRole("dialog", { name: "Preparar la sesión" });
  await expect(setup.getByRole("alert")).toContainText("Añade al menos un escenario");
  await expect(setup.locator(".session-item")).toHaveCount(0);
  const catalog = setup.getByRole("region", { name: "Escenarios", exact: true });
  await catalog.getByRole("button", { name: "Miedo", exact: true }).click();
  await expect(catalog.getByRole("button", { name: "Seleccionar El perro del vecino" })).toBeVisible();
  await expect(catalog.getByRole("button", { name: "Seleccionar Un sonido inesperado" })).toHaveCount(0);
  await addSessionScenarios(page, tower);
  await setup.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await expect(setup.getByRole("alert")).toContainText("Confirma");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await expect(page).toHaveURL(/practicar$/);
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Navegación principal" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Crear escenario" })).toHaveCount(0);
  await page.getByRole("button", { name: "Hacer una pausa" }).click();
  await page.getByRole("button", { name: "Terminar por hoy" }).click();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  await page.getByRole("link", { name: "Volver al espacio adulto" }).click();
  await page.goto("/practicar");
  await expect(page.getByRole("heading", { name: "Preparemos una historia juntos." })).toBeVisible();
});

test("child entry rejects unpublished scenarios and caregiver hides editing", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByLabel("Voy a acompañar como").selectOption("caregiver");
  await expect(page.getByRole("button", { name: "Crear escenario" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /pendientes de revisión/ })).toHaveCount(0);
  await page.evaluate(() => sessionStorage.setItem("emocontex-session-v1", JSON.stringify({ scenarioId: "scenario-4", id: "unpublished" })));
  await page.goto("/practicar");
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page.getByRole("heading", { name: "Esta historia no está disponible." })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Un sonido inesperado");
});

test("landing and preparation reflow on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.screenshot({ path: "/tmp/emocontex-landing-mobile.png", fullPage: true });
  await page.getByRole("link", { name: "Preparar una sesión" }).click();
  await page.getByRole("button", { name: "Preparar una sesión" }).click();
  const dialog = page.getByRole("dialog", { name: "Preparar la sesión" });
  const catalog = dialog.getByRole("region", { name: "Escenarios", exact: true });
  await expect(catalog.getByRole("searchbox")).toHaveCount(0);
  await expect(catalog.locator(".session-catalog-card").first().locator(".session-thumbnail")).toBeVisible();
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBeTruthy();
  const dialogBounds = await dialog.boundingBox();
  await addSessionScenarios(page, tower);
  expect(await dialog.boundingBox()).toEqual(dialogBounds);
  await dialog.getByRole("button", { name: "Orden (1)", exact: true }).click();
  expect(await dialog.boundingBox()).toEqual(dialogBounds);
  await expect(dialog.locator(".session-item")).toContainText("Mi torre se cayó");
  await dialog.getByRole("button", { name: "Escenarios", exact: true }).click();
  await expect(catalog.getByRole("button", { name: "Seleccionar Mi torre se cayó" })).toHaveAttribute("aria-pressed", "true");
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
});


for (const finish of ["complete", "exit"] as const) {
  test(`caregiver presentation survives child session ${finish}`, async ({ page }) => {
    await page.goto("/adultos");
    await page.getByLabel("Voy a acompañar como").selectOption("caregiver");
    await page.getByRole("button", { name: "Preparar una sesión" }).click();
    await addSessionScenarios(page, tower);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
    await expect(page).toHaveURL(/practicar$/);
    await page.getByRole("button", { name: "Empezar", exact: true }).click();
    if (finish === "complete") {
      await page.getByRole("button", { name: "Continuar", exact: true }).click();
      await page.getByRole("button", { name: "Enojo", exact: true }).click();
      await page.getByRole("button", { name: "Continuar", exact: true }).click();
      await page.getByRole("region", { name: "Elige una causa" }).getByRole("button").first().click();
      await page.getByRole("button", { name: "Terminar sesión" }).click();
      await page.getByRole("button", { name: "Ver resumen" }).click();
      await page.getByRole("link", { name: "Volver al espacio adulto", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Hacer una pausa" }).click();
      await page.getByRole("button", { name: "Terminar por hoy" }).click();
      await page.getByRole("button", { name: "Ver resumen" }).click();
      await page.getByRole("link", { name: "Volver al espacio adulto" }).click();
    }
    await expect(page).toHaveURL(/adultos$/);
    await expect(page.getByLabel("Voy a acompañar como")).toHaveValue("caregiver");
    await expect(page.getByRole("button", { name: "Crear escenario" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /pendientes de revisión/ })).toHaveCount(0);
    await page.reload();
    await expect(page.getByLabel("Voy a acompañar como")).toHaveValue("caregiver");
  });
}

test("invalid stored adult role falls back to the professional presentation", async ({ page }) => {
  await page.goto("/adultos");
  await page.evaluate(() => sessionStorage.setItem("emocontex-adult-role-v1", JSON.stringify({ role: "invalid" })));
  await page.reload();
  await expect(page.getByLabel("Voy a acompañar como")).toHaveValue("professional");
});

test("professional copy avoids prototype announcements and retains usage guidance", async ({ page }) => {
  const announcement = /\b(prototipo|demostración|demo)\b/i;
  await page.goto("/");
  await expect(page.locator("body")).not.toContainText(announcement);
  await page.getByText("¿Dónde se guarda la información?", { exact: true }).click();
  await expect(page.getByText(/No ingreses datos personales de niños/)).toBeVisible();
  await page.getByRole("link", { name: "Preparar una sesión", exact: true }).click();
  await expect(page.locator("body")).not.toContainText(announcement);
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Ayuda y orientación" }).click();
  await expect(page.getByRole("dialog")).toContainText("No hay cuentas, permisos de acceso ni sincronización");
  await expect(page.getByRole("dialog")).toContainText("publicarlas no constituye una validación clínica");
  await expect(page.getByRole("dialog")).not.toContainText(announcement);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Crear escenario", exact: true }).click();
  await expect(page.getByRole("button", { name: "Usar plantilla", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("sin generación con IA");
  await expect(page.getByRole("dialog")).not.toContainText(announcement);
});

test("interrupted activity is recorded without inflating completed counts", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  await addSessionScenarios(page, tower);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Enojo", exact: true }).click();
  await page.getByRole("button", { name: "Hacer una pausa" }).click();
  await page.getByRole("button", { name: "Terminar por hoy" }).click();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  await page.getByRole("link", { name: "Volver al espacio adulto" }).click();
  await expect(page.locator(".activity-list")).toContainText("Interrumpida");
  await expect(page.locator(".activity-list")).toContainText("Respuesta: Enojo");
  await expect(page.locator(".dashboard-stat").filter({ hasText: "Actividades completadas" }).locator("strong")).toHaveText("0");
  await expect(page.locator(".dashboard-stat").filter({ hasText: "Actividades interrumpidas" }).locator("strong")).toHaveText("1");
  await page.reload();
  await expect(page.locator(".activity-list")).toContainText("Interrumpida");
});

test("professional saves and exports usability feedback without sending it remotely", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Compartir comentarios" }).click();
  await page.getByLabel("Pantalla o actividad").selectOption("Actividad infantil");
  await page.getByLabel("¿Qué ocurrió?").fill("La instrucción de la emoción fue clara.");
  await page.getByLabel("¿Qué mejorarías? (opcional)").fill("Revisar las alternativas de causa.");
  await page.getByRole("button", { name: "Guardar comentario" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Comentario guardado" })).toBeVisible();
  await page.getByText("Comentarios guardados (1)", { exact: true }).click();
  await expect(page.locator(".feedback-list")).toContainText("Revisar las alternativas de causa.");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar comentarios" }).click();
  expect((await download).suggestedFilename()).toBe("emocontex-comentarios.json");
  await page.keyboard.press("Escape");
  await page.reload();
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Compartir comentarios" }).click();
  await expect(page.getByText("Comentarios guardados (1)", { exact: true })).toBeVisible();
});

test("canceling the GIF chooser keeps the scenario editor and its values open", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Crear escenario", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Crear un nuevo escenario" });
  const title = dialog.getByLabel("Título del escenario");
  await title.fill("Una historia que aún estoy escribiendo");

  await dialog.getByLabel("Subir un GIF propio").dispatchEvent("cancel", { bubbles: true });
  await expect(dialog).toBeVisible();
  await expect(title).toHaveValue("Una historia que aún estoy escribiendo");

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("clip gallery and templates use the scenario settings independently", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Crear escenario", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const context = dialog.getByRole("combobox", { name: "Contexto", exact: true });
  const emotion = dialog.getByRole("combobox", { name: "Emoción", exact: true });
  await expect(context).toHaveValue("Hogar");
  const homeClips = dialog.getByRole("group", { name: "Clips de Alegría en Hogar" });
  await expect(homeClips).toContainText("Jugar con harina al cocinar");
  const homeTile = await homeClips.getByRole("button").first().boundingBox();
  await expect(dialog.getByRole("button", { name: "Celebrar un gol" })).toHaveCount(0);

  await dialog.getByRole("button", { name: "Usar plantilla", exact: true }).click();
  const clipInstalled = await homeClips.getByRole("button", { name: /Jugar con harina al cocinar/ }).isEnabled();
  await expect(dialog.getByLabel("Título del escenario")).toHaveValue(clipInstalled ? "Jugar con harina al cocinar" : "Hoy cocinamos juntos");
  await expect(dialog.getByRole("group", { name: "Opciones del porqué" })).toBeVisible();
  if (clipInstalled) {
    await expect(dialog.locator(".clip-preview video")).toHaveAttribute("src", "/datasets/media/alegria-6.mp4");
    await expect(dialog.getByLabel("Texto de la opción 1")).toHaveValue("Le pusieron harina en la cara.");
    await expect(dialog.getByLabel("Texto de la opción 2")).toHaveValue("Los niños cocinan con su mamá.");
  }
  await expect(context).toHaveValue("Hogar");
  await expect(emotion).toHaveValue("Alegría");

  await context.selectOption("Amigos");
  const friendClips = dialog.getByRole("group", { name: "Clips de Alegría en Amigos" });
  await expect(friendClips).toContainText("Celebrar un gol");
  const friendTile = await friendClips.getByRole("button").first().boundingBox();
  expect(Math.abs((friendTile?.width ?? 0) - (homeTile?.width ?? 0))).toBeLessThan(1);
  await expect(dialog.getByRole("button", { name: "Jugar con harina al cocinar" })).toHaveCount(0);
  await emotion.selectOption("Miedo");
  await expect(dialog.getByText("Aún no hay clips de Miedo en Amigos.")).toBeVisible();
  await dialog.getByRole("button", { name: "Ver clips en Comunidad" }).click();
  await expect(context).toHaveValue("Comunidad");
  await expect(dialog.getByRole("group", { name: "Clips de Miedo en Comunidad" })).toContainText("Ver el instrumento del dentista");
  await expect(dialog.getByRole("button", { name: /araña/ })).toHaveCount(0);
});

test("the professional edits both cause cards and picks the correct answer", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Crear escenario", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const editor = dialog.getByRole("region", { name: "¿Por qué podría sentirse así?" });
  await expect(editor.getByRole("heading", { name: "¿Por qué podría sentirse así?" })).toBeVisible();
  await expect(editor.getByLabel("Texto de la opción 1")).toHaveValue("");
  await expect(editor.getByLabel("Texto de la opción 2")).toHaveValue("");
  await dialog.getByLabel("Título del escenario").fill("Un dibujo en el patio");
  const story = dialog.getByLabel("¿Qué ocurre en la historia?");
  await story.fill("Un perro empezó a ladrar. Sara dibujó en el patio.");
  await story.press("Tab");
  const feedback = dialog.getByRole("textbox", { name: "Mensaje al acertar la emoción" });
  await expect(feedback).toHaveAttribute("maxlength", "70");
  await expect(dialog.getByRole("button", { name: "Cargar imágenes", exact: true })).toHaveCount(0);
  const question = await editor.boundingBox();
  const message = await feedback.boundingBox();
  expect(message!.y).toBeLessThan(question!.y);
  await expect(editor.getByLabel("Texto de la opción 1")).toHaveValue("Un perro empezó a ladrar.");
  await expect(editor.getByLabel("Texto de la opción 2")).toHaveValue("Sara dibujó en el patio.");
  await editor.getByLabel("Texto de la opción 2").fill("Dibujó en el patio.");
  const chooseImage = page.waitForEvent("filechooser");
  await editor.getByLabel("Cambiar imagen de la opción 2").click();
  await (await chooseImage).setFiles("public/pictogramas/arasaac/8088.png");
  await expect(editor.locator('img[src^="data:image/"]')).toHaveCount(1);
  const secondAnswer = page.getByRole("radio", { name: "Marcar opción 2 como correcta" });
  const secondCard = editor.locator(".cause-edit-card").filter({ has: secondAnswer });
  await expect(secondCard).toBeVisible();
  await expect(secondCard.getByLabel("Cambiar imagen de la opción 2")).toHaveCount(0);
  await expect(secondAnswer).not.toBeChecked();
  await secondCard.click({ position: { x: 8, y: 8 } });
  await expect(secondAnswer).toBeChecked();
  await expect(secondCard).toHaveClass(/selected/);

  await feedback.fill("¡Bien visto! Fue por lo que pasó en el PATIO.");
  await dialog.getByRole("checkbox", { name: /He revisado la historia/ }).check();
  await dialog.getByRole("button", { name: "Aprobar y publicar" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Quita del mensaje de la emoción las pistas sobre el porqué");

  await feedback.fill("¡Qué bien identificaste la emoción!");
  await dialog.getByRole("checkbox", { name: /He revisado la historia/ }).check();
  await dialog.getByRole("button", { name: "Aprobar y publicar" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Biblioteca de escenarios", exact: false }).click();
  await page.getByRole("textbox", { name: "Buscar escenarios" }).fill("Un dibujo en el patio");
  await page.getByRole("button", { name: "Ver historia", exact: false }).click();
  await page.getByRole("button", { name: "Preparar esta historia" }).click();
  await page.getByRole("checkbox", { name: /He revisado los escenarios/ }).check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Tristeza", exact: true }).click();
  await expect(page.locator(".child-feedback")).toHaveText("Prueba otra vez.");
  await expect(page.getByRole("button", { name: "Tristeza", exact: true })).toHaveAttribute("data-result", "retry");
  const retry = page.locator(".emotion-retry-screen");
  await expect(retry).toHaveCSS("animation-name", "emotion-retry-screen");
  await expect(page.locator(".emotion-confetti")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Alegría", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Miedo", exact: true }).click();
  await expect(page.locator(".child-feedback")).toHaveText("Prueba otra vez.");
  await expect(retry).toHaveCSS("animation-name", "emotion-retry-screen");
  await page.getByRole("button", { name: "Alegría", exact: true }).click();
  await expect(retry).toHaveCount(0);
  await expect(page.locator(".child-feedback")).toHaveText("¡Qué bien identificaste la emoción!");
  await expect(page.getByRole("button", { name: "Alegría", exact: true })).toHaveAttribute("data-result", "correct");
  await expect(page.locator(".emotion-confetti > span")).toHaveCount(36);
  await expect(page.locator(".emotion-confetti > span").first()).toHaveCSS("animation-name", "emotion-confetti-burst");
  await expect(page.getByText("Dibujó en el patio.", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const options = page.getByRole("region", { name: "Elige una causa" });
  await expect(options.getByRole("button")).toHaveCount(2);
  await options.getByRole("button", { name: "Un perro empezó a ladrar.", exact: true }).click();
  await expect(options.getByRole("status")).toHaveText("Mira la historia otra vez.");
  const ownCard = options.getByRole("button", { name: "Dibujó en el patio.", exact: true });
  await expect(ownCard.locator('img[src^="data:image/"]')).toHaveCount(1);
  await ownCard.click();
  await expect(options.getByRole("status")).toHaveText("¡Encontraste la pista!");
  await expect(page.getByText("¡Qué bien identificaste la emoción!", { exact: true })).toHaveCount(0);
});

test("scenario editor rejects whitespace-only content", async ({ page }) => {
  await page.goto("/adultos");
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Crear escenario", exact: true }).click();
  await page.getByRole("button", { name: "Usar plantilla", exact: true }).click();
  await page.getByLabel("Título del escenario").fill("   ");
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Completa todos los campos");
});

test("completed session reload stays finished and history exports without duplicates", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  await addSessionScenarios(page, tower);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Enojo", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("region", { name: "Elige una causa" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Terminamos por hoy." })).toBeVisible();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  await page.getByRole("link", { name: "Volver al espacio adulto", exact: true }).click();
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible()) await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Progreso y seguimiento" }).click();
  await expect(page.locator(".activity-list article")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar seguimiento" }).click();
  expect((await download).suggestedFilename()).toBe("emocontex-actividades.json");
});

test("adult orders two stories, child resumes and returns device before summary", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Preparar la sesión" });
  const catalog = dialog.getByRole("region", { name: "Escenarios", exact: true });
  const order = dialog.getByRole("region", { name: "Orden de la sesión" });
  expect((await catalog.boundingBox())!.x).toBeLessThan((await order.boundingBox())!.x);
  const dialogBounds = await dialog.boundingBox();
  const resultsBounds = await catalog.locator(".session-catalog-results").boundingBox();
  const varietyCount = await catalog.locator(".session-catalog-card").count();
  await catalog.getByRole("button", { name: "Enojo", exact: true }).click();
  await expect(catalog.getByRole("heading", { name: "Enojo", exact: true })).toBeVisible();
  await expect(catalog.locator(".session-catalog-card")).not.toHaveCount(varietyCount);
  expect(await dialog.boundingBox()).toEqual(dialogBounds);
  expect(await catalog.locator(".session-catalog-results").boundingBox()).toEqual(resultsBounds);
  await expect(dialog.locator(".session-item")).toHaveCount(0);
  await addSessionScenarios(page, tower, playground);
  await expect(catalog).toBeVisible();
  await expect(order.locator(".session-item")).toHaveCount(2);
  await dialog.getByRole("button", { name: "Subir Un lugar en el juego", exact: true }).click();
  const ordered = dialog.locator(".session-selection li");
  await expect(ordered.first()).toContainText("Un lugar en el juego");
  await expect(ordered.first().locator(".session-index")).toHaveText("1");
  await expect(ordered.nth(1).locator(".session-index")).toHaveText("2");
  await dialog.getByRole("button", { name: "Revisar Un lugar en el juego", exact: true }).click();
  await expect(dialog.getByText(/Lucía llegó al patio/)).toBeVisible();
  await dialog.getByRole("button", { name: "Revisar Un lugar en el juego", exact: true }).click();
  await expect(dialog.getByText(/Lucía llegó al patio/)).toHaveCount(0);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await expect(page.getByRole("heading", { name: "2 historias" })).toBeVisible();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await expect(page.locator(".session-position")).toHaveText("Historia 1 de 2");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Miedo", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Miedo", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Hacer una pausa" }).click();
  await page.getByRole("button", { name: "Continuar mi historia" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("region", { name: "Elige una causa" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Siguiente historia" }).click();
  await expect(page.getByRole("heading", { name: "Mi torre se cayó" })).toBeVisible();
  await expect(page.locator(".session-position")).toHaveText("Historia 2 de 2");
  await expect(page.getByRole("button", { name: "Ver resumen" })).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".session-position")).toHaveText("Historia 2 de 2");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Alegría", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("region", { name: "Elige una causa" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await expect(page.getByText("Dale el dispositivo a tu acompañante.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Resumen de la sesión" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Terminamos por hoy." })).toBeVisible();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  const counts = page.locator(".session-summary-counts > div");
  await expect(counts.nth(0)).toHaveText("Completadas2 de 2");
  await expect(counts.nth(1)).toHaveText("Pendientes0");
  await expect(page.locator(".session-summary li")).toHaveCount(2);
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem("emocontex-sessions-v2")!));
  expect(records).toHaveLength(1);
  expect(records[0].activities).toHaveLength(2);
});


test("session thumbnails are generated from attached media", async ({ page }) => {
  const clip = datasetClips.find(item => item.id === "alegria-1")!;
  const mediaInstalled = existsSync("public/datasets/media/alegria-1.mp4");
  const samples = [
    { ...initialScenarios[0], title: "Escena con clip", context: clip.contexto, emotion: clip.emocion,
      media: { kind: "clip", id: clip.id } },
    { ...initialScenarios[1], title: "Escena con GIF", media: { kind: "gif", id: "test-gif", name: "prueba.gif" } },
  ];
  await page.goto("/adultos");
  await page.evaluate(async ({ samples, gif }) => {
    localStorage.setItem("emocontex-scenarios-v1", JSON.stringify(samples));
    const blob = new Blob([Uint8Array.from(atob(gif), char => char.charCodeAt(0))], { type: "image/gif" });
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("emocontex-media", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("gifs");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction("gifs", "readwrite");
        transaction.objectStore("gifs").add(blob, "test-gif");
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }, { samples, gif: "R0lGODlhAQABAIAAAP8AAAAA/yH5BAAFAAAALAAAAAABAAEAAAICRAEAIfkEAAUAAAAsAAAAAAEAAQAAAgJMAQA7" });
  await page.reload();

  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Preparar la sesión" });
  const catalog = dialog.getByRole("region", { name: "Escenarios", exact: true });
  const first = catalog.locator(".session-catalog-card").filter({ hasText: "Escena con clip" });
  if (mediaInstalled) {
    const frame = first.locator("canvas");
    await expect(frame).toBeVisible();
    const actual = await frame.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
    const expected = await page.evaluate(async () => {
      const video = document.createElement("video");
      await new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve();
        video.onerror = () => reject(video.error);
        video.preload = "auto";
        video.src = "/datasets/media/alegria-1.mp4";
      });
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 90;
      const scale = Math.min(video.videoWidth / canvas.width, video.videoHeight / canvas.height);
      const width = canvas.width * scale;
      const height = canvas.height * scale;
      canvas.getContext("2d")!.drawImage(video, (video.videoWidth - width) / 2, (video.videoHeight - height) / 2,
        width, height, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL();
    });
    expect(actual).toBe(expected);
  } else {
    await expect(first.locator(".session-thumbnail svg")).toBeVisible();
  }

  await catalog.getByRole("button", { name: "Ver relato de Escena con GIF" }).click();
  await expect(catalog.getByText(initialScenarios[1].story)).toBeVisible();
  const frame = catalog.locator(".session-catalog-card").filter({ hasText: "Escena con GIF" }).locator("canvas");
  await expect(frame).toBeVisible();
  const pixel = await frame.evaluate(canvas => Array.from((canvas as HTMLCanvasElement)
    .getContext("2d")!.getImageData(80, 45, 1, 1).data));
  expect(pixel).toEqual([255, 0, 0, 255]);
  const gifThumbnail = catalog.getByRole("button", { name: "Seleccionar Escena con GIF", exact: true });
  await expect(gifThumbnail.locator("canvas")).toBeVisible();
  await gifThumbnail.click();
  await expect(gifThumbnail).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".session-item")).toHaveCount(1);
  await expect(dialog.locator(".session-item")).toContainText("Escena con GIF");
  await gifThumbnail.click();
  await expect(gifThumbnail).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.locator(".session-item")).toHaveCount(0);
  await gifThumbnail.click();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  const animated = page.locator('.child-story img[src^="blob:"]');
  await expect(animated).toBeVisible();
  const hasLoop = await animated.evaluate(async image => {
    const response = await fetch((image as HTMLImageElement).src);
    return (await response.text()).includes("NETSCAPE2.0" + String.fromCharCode(3, 1, 0, 0, 0));
  });
  expect(hasLoop).toBe(true);
  await expect(page.getByRole("button", { name: "Ver GIF" })).toHaveCount(0);
});

test("early ending a set preserves pending stories and partial answers", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  await addSessionScenarios(page, tower, playground);
  await page.getByRole("button", { name: "Quitar Un lugar en el juego", exact: true }).click();
  await expect(page.locator(".session-item")).toHaveCount(1);
  await addSessionScenarios(page, playground);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Enojo", exact: true }).click();
  await page.getByRole("button", { name: "Hacer una pausa" }).click();
  await page.getByRole("button", { name: "Terminar por hoy" }).click();
  await expect(page.getByText("Dale el dispositivo a tu acompañante.")).toBeVisible();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  const summary = page.locator(".session-summary");
  await expect(summary.locator(".session-summary-counts > div").nth(0)).toHaveText("Completadas0 de 2");
  await expect(summary.locator(".session-summary-counts > div").nth(1)).toHaveText("Pendientes2");
  await expect(summary.getByText("Enojo", { exact: true })).toBeVisible();
});

test("withdrawn selected story never renders and remains unavailable in summary", async ({ page }) => {
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  await addSessionScenarios(page, tower);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.evaluate(() => localStorage.setItem("emocontex-scenarios-v1", "[]"));
  await page.reload();
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page.getByRole("heading", { name: "Esta historia no está disponible." })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Mi torre se cayó");
  await page.getByRole("button", { name: "Continuar sin esta historia" }).click();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  const counts = page.locator(".session-summary-counts > div");
  await expect(counts.nth(0)).toHaveText("Completadas0 de 1");
  await expect(counts.nth(1)).toHaveText("Pendientes0");
  await expect(counts.nth(2)).toHaveText("No disponibles1");
});

test("storage failure does not prevent handoff or exporting unsaved responses", async ({ page }) => {
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/adultos");
  await page.getByRole("button", { name: "Preparar una sesión", exact: true }).click();
  await addSessionScenarios(page, tower);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Abrir espacio infantil" }).click();
  await page.getByRole("button", { name: "Empezar" }).click();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Blocked", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: "Hacer una pausa" }).click();
  await page.getByRole("button", { name: "Terminar por hoy" }).click();
  await expect(page.getByRole("heading", { name: "Terminamos por hoy." })).toBeVisible();
  await expect(page.getByText(/No se pudo guardar el progreso/)).toBeVisible();
  await page.getByRole("button", { name: "Ver resumen" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Esta sesión no está guardada");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar sesión" }).click();
  expect((await download).suggestedFilename()).toBe("emocontex-sesion.json");
  await page.getByRole("link", { name: "Volver al espacio adulto" }).click();
  await expect(page).toHaveURL(/adultos$/);
});
