const URL_PATTERN = /https?:\/\/[^\s<>()\[\]"'`|]+/g;
const trimUrl = (url) => url.replace(/[.,;:!?*_]+$/, "");
const normalise = (url) => trimUrl(url).replace(/\/+$/, "");

// Looks at Tavily results: was a search attempted, and which URLs really came back?
export function searchEvidence(messages) {
  const urls = new Map();
  let attempted = false;

  for (const message of messages) {
    if (message.getType() !== "tool" || message.name !== "tavily_search") continue;
    attempted = true;

    try {
      for (const result of JSON.parse(message.content).results ?? []) {
        if (typeof result.url === "string") urls.set(normalise(result.url), result.url);
      }
    } catch {
      // error text, not search results
    }
  }

  return { attempted, urls };
}

// Removes links the search never returned and makes external evidence visible.
export function groundAnswer(answer, { attempted, urls }) {
  let cited = 0;

  let text = answer.replace(URL_PATTERN, (match) => {
    const url = trimUrl(match);
    if (urls.has(normalise(url))) {
      cited += 1;
      return match;
    }
    return `[unverified link removed]${match.slice(url.length)}`;
  });

  if (attempted && urls.size === 0) {
    text += "\n\nNote: the external search failed or returned nothing, so no online price comparison is confirmed.";
  } else if (attempted && cited === 0) {
    const list = [...urls.values()].slice(0, 5).map((url) => `- ${url}`).join("\n");
    text += `\n\nExternal sources retrieved through search:\n${list}`;
  }

  return text;
}
