import { execFile, spawnSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const { escenas } = JSON.parse(await readFile(new URL("./emocontex-dataset-piloto.json", import.meta.url), "utf8"));
const folder = new URL("../public/datasets/media/", import.meta.url);
const starting = process.argv.includes("--arranque");
const startupSignal = starting ? AbortSignal.timeout(45_000) : undefined;
await mkdir(folder, { recursive: true });

const run = promisify(execFile);
const ffmpeg = process.env.EMOCONTEX_FFMPEG || "ffmpeg";
const canMakeGifs = spawnSync(ffmpeg, ["-version"], { stdio: "ignore", windowsHide: true }).status === 0;
const gifFilter = "fps=9,scale=320:180:force_original_aspect_ratio=increase:flags=lanczos,crop=320:180,split[frames][colors];[colors]palettegen=max_colors=96:stats_mode=diff[palette];[frames][palette]paletteuse=dither=bayer:bayer_scale=4";

async function hasAsset(file) {
  const result = await stat(file).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  return result?.isFile() && result.size > 0;
}

async function prepareAnimation(clip) {
  if (!clip.gif || !canMakeGifs) return;
  const clipFile = new URL(clip.id + ".mp4", folder);
  const animation = new URL(clip.id + ".gif", folder);
  const firstFrame = new URL(clip.id + ".jpg", folder);
  if ((await hasAsset(animation)) && (await hasAsset(firstFrame))) return;
  const pendingGif = new URL(clip.id + "." + process.pid + ".gif.part", folder);
  const pendingFrame = new URL(clip.id + "." + process.pid + ".jpg.part", folder);
  const ffmpegOptions = ["-hide_banner", "-loglevel", "error", "-nostdin", "-y"];
  const options = { windowsHide: true };

  try {
    await run(ffmpeg, [...ffmpegOptions, "-ss", String(clip.gif.desde), "-i", fileURLToPath(clipFile),
      "-t", String(clip.gif.segundos), "-an", "-filter_complex_threads", "1", "-filter_complex", gifFilter,
      "-loop", "0", "-f", "gif", fileURLToPath(pendingGif)], options);
    await run(ffmpeg, [...ffmpegOptions, "-i", fileURLToPath(pendingGif), "-frames:v", "1", "-q:v", "3",
      "-f", "mjpeg", fileURLToPath(pendingFrame)], options);
    await rename(pendingGif, animation);
    await rename(pendingFrame, firstFrame);
  } finally {
    await Promise.all([rm(pendingGif, { force: true }), rm(pendingFrame, { force: true })]);
  }
}

async function isMp4(file) {
  const handle = await open(file, "r").catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (!handle) return false;
  try {
    const header = Buffer.alloc(8);
    const { bytesRead } = await handle.read(header);
    return bytesRead === header.length && header.toString("ascii", 4, 8) === "ftyp";
  } finally {
    await handle.close();
  }
}

async function download(clip) {
  const source = new URL(clip.fuente.url);
  const videoId = source.pathname.match(/-(\d+)\/$/)?.[1];
  if (!/^(alegria|tristeza|miedo|enojo|sorpresa|asco)-[1-9]\d*$/.test(clip.id) ||
      source.origin !== "https://www.pexels.com" || !source.pathname.startsWith("/video/") || !videoId) {
    throw new Error("La ficha no contiene un video de Pexels válido.");
  }

  const target = new URL(`${clip.id}.mp4`, folder);
  if (await isMp4(target)) return "ya estaba disponible";
  const temporary = new URL(`${clip.id}.${process.pid}.part`, folder);
  try {
    const signal = startupSignal ?? AbortSignal.timeout(90_000);
    let media;
    for (const query of ["?w=640", "?h=640", "?w=426", "?h=480", "?w=960", ""]) {
      const response = await fetch(`https://www.pexels.com/download/video/${videoId}/${query}`, {
        redirect: "manual", signal,
      });
      await response.body?.cancel();
      if (response.status === 404) continue;
      const location = response.headers.get("location");
      if (!location) throw new Error(`Pexels respondió ${response.status}.`);
      media = new URL(location);
      break;
    }
    if (!media || media.origin !== "https://videos.pexels.com" ||
        !media.pathname.startsWith(`/video-files/${videoId}/`) || !media.pathname.endsWith(".mp4")) {
      throw new Error("Pexels no devolvió un enlace MP4 válido.");
    }
    const video = await fetch(media, { redirect: "error", signal });
    if (!video.ok || !video.body) throw new Error(`La descarga respondió ${video.status}.`);
    await pipeline(Readable.fromWeb(video.body), createWriteStream(temporary));
    if (!(await isMp4(temporary))) throw new Error("El archivo descargado no es un MP4.");
    await rename(temporary, target);
    return "descargado";
  } finally {
    await rm(temporary, { force: true });
  }
}

let failed = 0;
for (let index = 0; index < escenas.length; index += 3) {
  await Promise.all(escenas.slice(index, index + 3).map(async clip => {
    try {
      const result = await download(clip);
      await prepareAnimation(clip);
      if (!starting || result === "descargado") console.log(`${clip.id} — ${result}`);
    } catch (error) {
      failed++;
      console.error(`${clip.id} — ${error.message}`);
    }
  }));
}

console.log(`${escenas.length - failed}/${escenas.length} clips disponibles.`);
if (!starting && !canMakeGifs && escenas.some(clip => clip.gif)) {
  console.log("Con FFmpeg instalado puedes generar los GIF y sus miniaturas al volver a ejecutar este comando.");
}
if (failed) {
  if (starting) console.error("El catálogo audiovisual está incompleto. Ejecuta el comando dataset:descargar para reintentar y reinicia Emocontex.");
  else process.exitCode = 1;
}
