import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
  existsSync,
  copyFileSync,
  globSync,
} from "fs";
import { join, relative, dirname, extname } from "path";
import chokidar from "chokidar";
import { warnUncachedEmbeds } from "../shared/warn-uncached.js";

const URL_LINE = /^https?:\/\/\S+$/;
const INLINE_URL = /(?<!\]\()(?<![="'<])https?:\/\/[^\s<>"'`]+/g;
const TRAIL_PUNCT = /[.,;:!?]+$/;

const TERA_DELIMITER = /\{\{|\{%|\{#/;
const INLINE_CODE = /(`+[^`]*`+)/;
const ROOT_RELATIVE_IMAGE = /(\]\(|src=")\/(images\/[^)\s"]+)/g;

// Zola 0.23 は本文を Markdown として解析する前に Tera のテンプレートとして描画する
// コード中の `{{` などが構文エラーになるので raw で囲む
function wrapInRaw(text: string): string {
  return `{% raw %}${text}{% endraw %}`;
}


// サイトを base_url のパスの下で配信するので、`/images/` で始まるパスはそのままでは届かない
function resolveImagePaths(line: string): string {
  return line.replace(
    ROOT_RELATIVE_IMAGE,
    (_, prefix: string, path: string) => `${prefix}{{ get_url(path="${path}") }}`
  );
}

// インラインコードの中の URL をリンクにすると HTML がそのまま表示されるので、コードとそれ以外を分けて扱う
function transformProse(line: string): string {
  return line
    .split(INLINE_CODE)
    .map((segment) => {
      if (!INLINE_CODE.test(segment)) return wrapInlineUrls(resolveImagePaths(segment));
      return TERA_DELIMITER.test(segment) ? wrapInRaw(segment) : segment;
    })
    .join("");
}

function wrapInlineUrls(line: string): string {
  return line.replace(INLINE_URL, (match) => {
    const trimmed = match.replace(TRAIL_PUNCT, "");
    const trail = match.slice(trimmed.length);
    try {
      new URL(trimmed);
    } catch {
      return match;
    }
    return `<a href="${trimmed}" target="_blank" rel="noreferrer noopener">${trimmed}</a>${trail}`;
  });
}

function urlToComponent(url: string): string {
  try {
    const { hostname } = new URL(url);
    if (hostname === "x.com" || hostname === "twitter.com") {
      return `{{ <x_post url="${url}" /> }}`;
    }
  } catch {
    // fall through
  }
  return `{{ <card url="${url}" /> }}`;
}

export function transformMd(text: string): string {
  const lines = text.split(/\r?\n/);
  let inFrontmatter = false;
  let inCodeFence = false;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];

    if (i === 0 && (raw === "+++" || raw === "---")) {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (raw === "+++" || raw === "---") inFrontmatter = false;
      continue;
    }
    if (/^```/.test(raw) || /^~~~/.test(raw)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) {
      if (TERA_DELIMITER.test(raw)) lines[i] = wrapInRaw(raw);
      continue;
    }

    if (!URL_LINE.test(raw)) {
      lines[i] = transformProse(raw);
      continue;
    }

    const prev = i === 0 ? "" : lines[i - 1];
    const next = i === lines.length - 1 ? "" : lines[i + 1];
    if (prev.trim() !== "" || next.trim() !== "") {
      lines[i] = transformProse(raw);
      continue;
    }

    try {
      new URL(raw);
    } catch {
      continue;
    }

    lines[i] = urlToComponent(raw);
  }

  return lines.join("\n");
}

function writeIfChanged(outPath: string, content: string): boolean {
  if (existsSync(outPath)) {
    const existing = readFileSync(outPath, "utf-8");
    if (existing === content) return false;
  }
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, content, "utf-8");
  return true;
}

function copyIfChanged(srcPath: string, outPath: string): boolean {
  if (existsSync(outPath)) {
    const src = readFileSync(srcPath);
    const dst = readFileSync(outPath);
    if (src.equals(dst)) return false;
  }
  mkdirSync(dirname(outPath), { recursive: true });
  copyFileSync(srcPath, outPath);
  return true;
}

function processFile(srcPath: string, outPath: string): boolean {
  if (extname(srcPath) === ".md") {
    const text = readFileSync(srcPath, "utf-8");
    return writeIfChanged(outPath, transformMd(text));
  }
  return copyIfChanged(srcPath, outPath);
}

export interface PreprocessOpts {
  srcDir: string;
  outDir: string;
}

export interface WatcherOpts extends PreprocessOpts {
  /** cache/ を含むツールルート。未取得埋め込みの warn 判定に使う。 */
  toolDir: string;
}

function listFiles(rootDir: string): string[] {
  return globSync("**/*", { cwd: rootDir, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

export async function runPreprocess(opts: PreprocessOpts): Promise<void> {
  console.log("embed-gen[preprocess]: sync src/ → content/");
  const { srcDir, outDir } = opts;

  const relPaths = new Set(
    listFiles(srcDir).map((f) => relative(srcDir, f))
  );

  let modified = 0;

  for (const rel of relPaths) {
    if (processFile(join(srcDir, rel), join(outDir, rel))) {
      console.log(`  write: ${rel}`);
      modified++;
    }
  }

  for (const outPath of listFiles(outDir)) {
    const rel = relative(outDir, outPath);
    if (!relPaths.has(rel)) {
      rmSync(outPath);
      console.log(`  prune: ${rel}`);
      modified++;
    }
  }

  console.log(`  ${modified} file(s) updated`);
}

export async function runWatcher(opts: WatcherOpts): Promise<void> {
  const { srcDir, outDir, toolDir } = opts;

  // 起動時に一度同期して orphan 掃除 + content/ を完全な状態にしてから watch
  await runPreprocess(opts);
  warnUncachedEmbeds(outDir, toolDir);

  console.log(`embed-gen[preprocess]: watching ${srcDir}`);

  const watcher = chokidar.watch(srcDir, {
    ignoreInitial: true,
    persistent: true,
  });

  function onFile(srcPath: string): void {
    try {
      const rel = relative(srcDir, srcPath);
      const outPath = join(outDir, rel);
      if (processFile(srcPath, outPath)) {
        console.log(`[preprocess] write: ${rel}`);
        warnUncachedEmbeds(outDir, toolDir);
      }
    } catch (err) {
      console.error(`[preprocess] error for ${srcPath}:`, err);
    }
  }

  function onUnlink(srcPath: string): void {
    try {
      const rel = relative(srcDir, srcPath);
      const outPath = join(outDir, rel);
      if (existsSync(outPath)) {
        rmSync(outPath);
        console.log(`[preprocess] remove: ${rel}`);
      }
    } catch (err) {
      console.error(`[preprocess] error removing ${srcPath}:`, err);
    }
  }

  function onUnlinkDir(srcPath: string): void {
    try {
      const rel = relative(srcDir, srcPath);
      const outPath = join(outDir, rel);
      if (existsSync(outPath)) {
        rmSync(outPath, { recursive: true });
        console.log(`[preprocess] remove dir: ${rel}`);
      }
    } catch (err) {
      console.error(`[preprocess] error removing dir ${srcPath}:`, err);
    }
  }

  watcher.on("add", onFile);
  watcher.on("change", onFile);
  watcher.on("unlink", onUnlink);
  watcher.on("unlinkDir", onUnlinkDir);
  watcher.on("error", (err) => console.error("[preprocess] watcher error:", err));

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      void watcher.close().then(resolve);
    });
    process.on("SIGTERM", () => {
      void watcher.close().then(resolve);
    });
  });
}
