import { execFileSync } from "node:child_process";
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const branchArg = args.indexOf("--branch");
const branch = branchArg !== -1 ? args[branchArg + 1] : "gh-pages";
const messageArg = args.indexOf("--message");
const message =
  messageArg !== -1
    ? args[messageArg + 1]
    : `Deploy landing: ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;

function git(cwd, gitArgs, options = {}) {
  return execFileSync("git", gitArgs, {
    cwd,
    encoding: "utf8",
    stdio: options.inherit ? "inherit" : "pipe",
  });
}

function gitQuiet(cwd, gitArgs) {
  try {
    return git(cwd, gitArgs).trim();
  } catch {
    return "";
  }
}

function fail(text) {
  console.error(`\n${text}\n`);
  process.exit(1);
}

// 1. Проверки репозитория и remote.
if (!existsSync(join(root, ".git"))) {
  fail("Это не git-репозиторий. Выполните: git init");
}

const remote = gitQuiet(root, ["remote", "get-url", "origin"]);
if (!remote) {
  fail(
    [
      "Не настроен remote origin.",
      "",
      "Добавьте репозиторий GitHub и повторите деплой:",
      "  git remote add origin https://github.com/USER/REPO.git",
      "  git push -u origin main",
      "  npm run deploy",
    ].join("\n")
  );
}

// 2. Сборка.
console.log("→ Сборка dist/");
execFileSync(process.execPath, [join(root, "scripts", "build.mjs")], {
  cwd: root,
  stdio: "inherit",
});

if (dryRun) {
  console.log("\nDry-run: dist/ собран, push пропущен.");
  process.exit(0);
}

// 3. Временный worktree для ветки публикации.
const worktree = join(
  tmpdir(),
  `photoqualy-${branch}-${Date.now().toString(36)}`
);

function cleanup() {
  try {
    git(root, ["worktree", "remove", "--force", worktree], { inherit: false });
  } catch {
    // Если worktree уже удалён — просто чистим папку.
  }
  rm(worktree, { recursive: true, force: true }).catch(() => {});
}

try {
  const localBranch = gitQuiet(root, ["rev-parse", "--verify", `refs/heads/${branch}`]);
  const remoteBranch = gitQuiet(root, ["ls-remote", "--heads", "origin", branch]);

  console.log(`→ Подготовка ветки ${branch}`);

  if (localBranch) {
    git(root, ["worktree", "add", worktree, branch], { inherit: true });
  } else if (remoteBranch) {
    git(root, ["fetch", "origin", branch], { inherit: true });
    git(root, ["worktree", "add", "-b", branch, worktree, `origin/${branch}`], {
      inherit: true,
    });
  } else {
    git(root, ["worktree", "add", "--detach", worktree], { inherit: true });
    git(worktree, ["checkout", "--orphan", branch], { inherit: true });
    gitQuiet(worktree, ["rm", "-rf", "."]);
  }

  // 4. Очистка worktree и копирование dist.
  for (const entry of await readdir(worktree)) {
    if (entry === ".git") continue;
    await rm(join(worktree, entry), { recursive: true, force: true });
  }

  for (const entry of await readdir(dist)) {
    await cp(join(dist, entry), join(worktree, entry), { recursive: true });
  }

  await writeFile(join(worktree, ".nojekyll"), "");

  // 5. Коммит и push.
  git(worktree, ["add", "-A"], { inherit: true });

  const status = git(worktree, ["status", "--porcelain"]).trim();
  if (!status) {
    console.log("→ Изменений нет, публикация не требуется.");
  } else {
    git(worktree, ["-c", "user.name=PhotoQualy Deploy", "-c", "user.email=deploy@photoqualy.local", "commit", "-m", message], {
      inherit: true,
    });
    console.log(`→ Push origin ${branch}`);
    git(worktree, ["push", "origin", branch], { inherit: true });
    console.log("\nГотово. Включите GitHub Pages: Settings → Pages → Branch:");
    console.log(`  ${branch} / (root)`);
  }
} catch (error) {
  fail(
    [
      "Деплой не удался.",
      error && error.message ? error.message : String(error),
      "",
      "Проверьте доступ к remote и повторите: npm run deploy",
    ].join("\n")
  );
} finally {
  cleanup();
}
