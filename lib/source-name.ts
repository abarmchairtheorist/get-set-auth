/** A page's title. If it has none, its address says it in words, such as "Working with OAuth". */
export function sourceName({ title, url }: { title: string; url: string }): string {
  if (!/^https?:\/\//.test(title)) return title;
  const { hostname, pathname } = new URL(url);
  const last = pathname.split("/").filter(Boolean).at(-1);
  if (!last) return hostname;
  let part = last;
  try {
    part = decodeURIComponent(last);
  } catch {
    // A badly encoded address still gives a usable name.
  }
  const words = part
    .replace(/\.(md|html?|pdf|aspx?|php)$/i, "")
    .replace(/[-_+\s]+/g, " ")
    .replace(/\b(\d) (\d)\b/g, "$1.$2")
    .trim();
  if (!/[a-z]{2}/i.test(words)) return hostname;
  const named = words.replace(/\b(api|cli|sdk|faq)\b/gi, (word) => word.toUpperCase()).replace(/\boauth\b/gi, "OAuth");
  return named[0].toUpperCase() + named.slice(1);
}
