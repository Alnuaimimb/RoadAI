import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const sourceRoot = path.join(projectRoot, "camera-runtime");
const outputRoot = path.join(projectRoot, "public", "camera-kit-assets");

async function pathExists(targetPath) {
  try {
    await stat(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function pruneGeneratedFiles(targetPath) {
  if (!(await pathExists(targetPath))) {
    return;
  }

  for (const entry of await readdir(targetPath, { withFileTypes: true })) {
    const entryPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__pycache__") {
        await rm(entryPath, { recursive: true, force: true });
        continue;
      }

      await pruneGeneratedFiles(entryPath);
    }
  }
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(path.join(projectRoot, "public"), { recursive: true });
await cp(sourceRoot, outputRoot, { recursive: true });
await pruneGeneratedFiles(outputRoot);
