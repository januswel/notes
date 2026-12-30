import { Resvg } from "@resvg/resvg-js";
import { existsSync, globSync, mkdirSync, readFileSync, statSync, writeFileSync } from "fs";
import { basename, join, resolve } from "path";
import satori from "satori";
import { parse } from "smol-toml";

const WIDTH = 1200;
const HEIGHT = 630;
const ZOLA_SECTION_FILE_SLUG = "_index";
const FONT_WEIGHT = 700;

const baseDir = resolve(import.meta.dirname, "../../..");
const contentDir = join(baseDir, "content");
const outputDir = join(baseDir, "static/og");
const fontPath = join(import.meta.dirname, "../fonts/NotoSansJP-Bold.ttf");
const siteConfigPath = join(baseDir, "zola.toml");
// satori と resvg のバージョンが変わると描画が変わりうる
const lockfilePath = join(baseDir, "pnpm-lock.yaml");
const SOURCE_PATHS_OF_EVERY_IMAGE = [siteConfigPath, fontPath, lockfilePath, import.meta.filename];

interface SiteConfig {
  title: string;
}

interface OgImage {
  title: string;
  outputPath: string;
  sourcePaths: string[];
}

interface FrontMatter {
  title?: string;
}

const fontData = readFileSync(fontPath);
const siteConfig = parse(readFileSync(siteConfigPath, "utf-8")) as unknown as SiteConfig;

function parseFrontMatter(content: string): FrontMatter | null {
  const match = content.match(/^\+\+\+\s*\n([\s\S]*?)\n\+\+\+/);
  return match ? (parse(match[1]) as FrontMatter) : null;
}

function isUpToDate(outputPath: string, sourcePaths: string[]): boolean {
  if (!existsSync(outputPath)) return false;
  const outputModifiedAt = statSync(outputPath).mtimeMs;
  // 同じ時刻に入力が変わった場合を取りこぼさないよう、時刻が同じなら作り直す
  return sourcePaths.every((sourcePath) => statSync(sourcePath).mtimeMs < outputModifiedAt);
}

async function generateOgImage(title: string, outputPath: string) {
  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
          padding: "40px",
          boxSizing: "border-box",
        },
        children: [
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                width: "100%",
                flex: 1,
                borderRadius: "12px",
                background: "rgba(255,255,255,0.05)",
                padding: "40px 60px",
                boxSizing: "border-box",
              },
              children: {
                type: "div",
                props: {
                  style: {
                    fontSize: "48px",
                    fontWeight: FONT_WEIGHT,
                    color: "#ffffff",
                    textAlign: "center",
                    lineHeight: 1.5,
                    wordBreak: "break-word",
                  },
                  children: title,
                },
              },
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                justifyContent: "flex-end",
                width: "100%",
                marginTop: "12px",
              },
              children: {
                type: "div",
                props: {
                  style: {
                    fontSize: "24px",
                    fontWeight: FONT_WEIGHT,
                    color: "rgba(255,255,255,0.5)",
                  },
                  children: siteConfig.title,
                },
              },
            },
          },
        ],
      },
    },
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [{ name: "Noto Sans JP", data: fontData, weight: FONT_WEIGHT, style: "normal" }],
    }
  );

  const png = new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
  writeFileSync(outputPath, png);
  console.log(`Generated: ${outputPath}`);
}

function listOgImages(): OgImage[] {
  const images: OgImage[] = [];

  for (const contentPath of globSync(join(contentDir, "**/*.md"))) {
    const slug = basename(contentPath, ".md");
    if (slug === ZOLA_SECTION_FILE_SLUG) continue;

    const frontMatter = parseFrontMatter(readFileSync(contentPath, "utf-8"));
    if (!frontMatter?.title) continue;

    images.push({
      title: frontMatter.title,
      outputPath: join(outputDir, `${slug}.png`),
      sourcePaths: [contentPath, ...SOURCE_PATHS_OF_EVERY_IMAGE],
    });
  }
  return images;
}

async function main() {
  mkdirSync(outputDir, { recursive: true });

  const images = listOgImages();
  let generatedCount = 0;
  for (const image of images) {
    if (isUpToDate(image.outputPath, image.sourcePaths)) continue;
    await generateOgImage(image.title, image.outputPath);
    generatedCount++;
  }
  console.log(`Generated ${generatedCount} image(s), ${images.length - generatedCount} up to date`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
