export function extractDroppedImageUrl(dt: DataTransfer): string | null {
  // 1. Check HTML payload (Pinterest, Unsplash, Chrome/Edge image drags include <img src="...">)
  const html = dt.getData("text/html");
  if (html) {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match?.[1]) {
      const decoded = match[1].replace(/&amp;/g, "&").trim();
      if (decoded.startsWith("http://") || decoded.startsWith("https://")) {
        return decoded;
      }
    }
  }

  // 2. Check URI list
  const uriList = dt.getData("text/uri-list");
  if (uriList) {
    const first = uriList
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.startsWith("http://") || l.startsWith("https://"));
    if (first) return first;
  }

  // 3. Fallback plain text URL
  const plain = dt.getData("text/plain").trim();
  if (plain.startsWith("http://") || plain.startsWith("https://")) {
    return plain;
  }

  return null;
}
