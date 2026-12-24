import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

/** Server only. Both jobs use DATABASE_URL as the secret, so no extra setting is needed. */
const keyed = (purpose: string, text: string) =>
  createHmac("sha256", process.env.DATABASE_URL ?? "none")
    .update(`${purpose}\n${text}`)
    .digest("hex")
    .slice(0, 32);

/**
 * Stands for one visitor when counting. The address itself is never saved.
 * Visitors without a readable address share one count.
 */
export function visitorKey(address: string | null): string {
  return keyed("visitor", network(address?.trim() ?? ""));
}

/** One home or phone usually has a whole /64 of IPv6 addresses, so count that as one. */
function network(address: string): string {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
  if (mapped) return mapped;
  if (isIP(address) !== 6) return isIP(address) === 4 ? address : "unknown";
  const [head, tail] = address.toLowerCase().split("%")[0].split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const gap = tail === undefined ? [] : Array(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...gap, ...right].slice(0, 4).map((part) => parseInt(part, 16).toString(16)).join(":");
}

/**
 * Proves a name and site were offered by us. Without it anybody could send a
 * form that gives one company's name to another company's site.
 */
export const signChoice = (site: string, name: string) => keyed("choice", `${site}\n${name}`);

export function isOurChoice(site: string, name: string, token: string): boolean {
  const expected = Buffer.from(signChoice(site, name));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Names reach a model and page titles, so keep only what a name needs. */
export const cleanName = (name: string) =>
  name
    .replace(/[^\p{L}\p{N} .&'+!-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60)
    .trim();
