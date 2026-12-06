import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");

const entries = [
  "index.html",
  "assets",
  "robots.txt",
  "sitemap.xml",
  "CNAME",
];

async function copyEntry(name) {
  const from = join(root, name);
  if (!existsSync(from)) return;
  await cp(from, join(dist, name), { recursive: true });
  console.log(`  + ${name}`);
}

async function dirSize(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      total += await dirSize(full);
    } else {
      total += (await stat(full)).size;
    }
  }
  return total;
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

console.log("Сборка статического лендинга:");
for (const entry of entries) {
  await copyEntry(entry);
}

// GitHub Pages не должен прогонять файлы через Jekyll.
await cp(join(root, ".nojekyll"), join(dist, ".nojekyll")).catch(async () => {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(join(dist, ".nojekyll"), "");
});

const size = await dirSize(dist);
console.log(`Готово: dist/ (${(size / 1024).toFixed(1)} КБ)`);
