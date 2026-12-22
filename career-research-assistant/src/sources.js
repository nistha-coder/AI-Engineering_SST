const URL_PATTERN = /https?:\/\/[^\s<>()\[\]"'`|]+/g;

const trimUrl = (url) => url.replace(/[.,;:!?*_]+$/, "");
const normalise = (url) => trimUrl(url).replace(/\/+$/, "");

// Collects URLs only from Tavily tool results that actually succeeded.
export function retrievedUrls(messages) {
  const urls = new Map();

  for (const message of messages) {
    if (message.getType() !== "tool" || message.status === "error") continue;

    let payload;
    try {
      payload = JSON.parse(message.content);
    } catch {
      continue; // error text, not search results
    }

    for (const result of payload?.results ?? []) {
      if (typeof result.url === "string") urls.set(normalise(result.url), result.url);
    }
  }

  return urls;
}

// Removes links the search never returned, and guarantees real sources are listed.
export function groundLinks(answer, urls) {
  let cited = 0;

  const checked = answer.replace(URL_PATTERN, (match) => {
    const url = trimUrl(match);
    const tail = match.slice(url.length);
    if (urls.has(normalise(url))) {
      cited += 1;
      return match;
    }
    return `[unverified link removed]${tail}`;
  });

  if (cited > 0) return checked;

  const list = [...urls.values()].slice(0, 5).map((url) => `- ${url}`).join("\n");
  return `${checked}\n\nSources retrieved through search:\n${list}`;
}
