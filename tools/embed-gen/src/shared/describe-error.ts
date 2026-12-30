const CAUSE_SEPARATOR = ": ";

function describeWithCode(error: Error): string {
  const code = (error as NodeJS.ErrnoException).code;
  // Node のエラーは文言に code を含むものと含まないものがあるので、重ねて出さない
  if (typeof code !== "string" || error.message.includes(code)) {
    return error.message;
  }
  return error.message ? `${code} ${error.message}` : code;
}

// fetch の接続失敗は message が "fetch failed" だけで、DNS や TLS などの原因は cause に入る
export function describeError(err: unknown): string {
  const descriptions: string[] = [];
  const visited = new Set<unknown>();
  let current = err;
  while (current instanceof Error && !visited.has(current)) {
    visited.add(current);
    descriptions.push(describeWithCode(current));
    current = current.cause;
  }
  if (!(current instanceof Error) && (current !== undefined || descriptions.length === 0)) {
    descriptions.push(String(current));
  }
  return descriptions.join(CAUSE_SEPARATOR);
}
