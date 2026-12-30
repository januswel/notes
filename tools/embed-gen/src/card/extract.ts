import { Parser } from "htmlparser2";

export interface ExtractedMeta {
  title?: string;
  description?: string;
  siteName?: string;
  imageUrl?: string;
}

type MetaKeyAttribute = "property" | "name";
type MetaSelector = readonly [attribute: MetaKeyAttribute, value: string];

const META_KEY_ATTRIBUTES: readonly MetaKeyAttribute[] = ["property", "name"];

// 配列の前にあるものを優先する
const TITLE_SELECTORS: readonly MetaSelector[] = [
  ["property", "og:title"],
  ["name", "twitter:title"],
];
const DESCRIPTION_SELECTORS: readonly MetaSelector[] = [
  ["property", "og:description"],
  ["name", "twitter:description"],
  ["name", "description"],
];
const SITE_NAME_SELECTORS: readonly MetaSelector[] = [
  ["property", "og:site_name"],
];
const IMAGE_SELECTORS: readonly MetaSelector[] = [
  ["property", "og:image"],
  ["property", "og:image:url"],
  ["name", "twitter:image"],
  ["name", "twitter:image:src"],
];

const CARRIAGE_RETURN_NEWLINE = /\r\n?/g;

// HTML の仕様は解析の前に改行を LF にそろえると定めている
// htmlparser2 はこの前処理をしないので、CRLF の HTML で content に CR が残る
function normalizeNewlines(html: string): string {
  return html.replace(CARRIAGE_RETURN_NEWLINE, "\n");
}

function toMetaKey(attribute: MetaKeyAttribute, value: string): string {
  return `${attribute}=${value}`;
}

interface MetaAndTitle {
  metaContents: Map<string, string | undefined>;
  title: string | undefined;
}

function collectMetaAndTitle(html: string): MetaAndTitle {
  const metaContents = new Map<string, string | undefined>();
  let title: string | undefined;
  let isInsideFirstTitle = false;

  const parser = new Parser({
    onopentag(name, attributes) {
      if (name === "title" && title === undefined) {
        title = "";
        isInsideFirstTitle = true;
        return;
      }
      if (name !== "meta") return;
      for (const attribute of META_KEY_ATTRIBUTES) {
        const value = attributes[attribute];
        if (value === undefined) continue;
        const key = toMetaKey(attribute, value);
        // 同じ指定の meta が複数あるサイトでは、最初の要素を正とする
        if (!metaContents.has(key)) metaContents.set(key, attributes.content);
      }
    },
    ontext(text) {
      if (isInsideFirstTitle) title += text;
    },
    onclosetag(name) {
      if (name === "title") isInsideFirstTitle = false;
    },
  });
  parser.write(html);
  parser.end();

  return { metaContents, title };
}

function pickContent(
  metaContents: Map<string, string | undefined>,
  selectors: readonly MetaSelector[]
): string | undefined {
  for (const [attribute, value] of selectors) {
    const content = metaContents.get(toMetaKey(attribute, value))?.trim();
    if (content) return content;
  }
  return undefined;
}

export function extractMeta(html: string, baseUrl: string): ExtractedMeta {
  const { metaContents, title: titleElementText } = collectMetaAndTitle(
    normalizeNewlines(html)
  );

  const title =
    pickContent(metaContents, TITLE_SELECTORS) ??
    (titleElementText?.trim() || undefined);
  const image = pickContent(metaContents, IMAGE_SELECTORS);

  let imageUrl: string | undefined;
  if (image) {
    try {
      imageUrl = new URL(image, baseUrl).toString();
    } catch {
      // 画像 URL が不正でも、画像なしのカードとして扱う
    }
  }

  return {
    title,
    description: pickContent(metaContents, DESCRIPTION_SELECTORS),
    siteName: pickContent(metaContents, SITE_NAME_SELECTORS),
    imageUrl,
  };
}
