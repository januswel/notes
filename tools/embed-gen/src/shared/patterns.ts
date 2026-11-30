/** `{{ <card url="..." /> }}` の URL 引数を捕捉する。 */
export const CARD_COMPONENT_PATTERN =
  /\{\{\s*<card\s+url\s*=\s*"([^"]+)"\s*\/>\s*\}\}/g;

/** `{{ <x_post url="..." /> }}` の URL 引数を捕捉する。 */
export const XPOST_COMPONENT_PATTERN =
  /\{\{\s*<x_post\s+url\s*=\s*"([^"]+)"\s*\/>\s*\}\}/g;
