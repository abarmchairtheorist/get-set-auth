/** The host in an address, with or without https://. Null for a plain name. */
export function hostOf(text: string): string | null {
  if (/\s/.test(text) || !text.includes(".")) return null;
  const url = /^https?:\/\//.test(text) ? text : `https://${text}`;
  return URL.canParse(url) ? new URL(url).hostname : null;
}
