import { readdir } from "node:fs/promises";
import { join } from "node:path";
import Workspace from "../components/workspace";
import { datasetClips } from "../lib/scenario-media";

export const dynamic = "force-dynamic";

export default async function AdultPage() {
  const files = await readdir(join(process.cwd(), "public", "datasets", "media"), { withFileTypes: true })
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
  const installed = new Set(files.filter(entry => entry.isFile()).map(entry => entry.name));
  const availableClips = datasetClips.filter(clip => installed.has(`${clip.id}.mp4`)).map(clip => clip.id);
  return <Workspace availableClips={availableClips} />;
}
