const FETCH_INTERVAL_MS = 250;

// 記事のリンクは同じサイトに偏るので、続けて取得すると相手に負荷をかける
export function waitBetweenFetches(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, FETCH_INTERVAL_MS));
}
