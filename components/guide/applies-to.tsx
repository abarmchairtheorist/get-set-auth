import { productAnswer } from "@/lib/format";
import type { Guide } from "@/types/guide";

/** Shown only when the guide covers several of the provider's products. */
export function AppliesTo({ guide, products }: { guide: Guide; products?: string[] }) {
  const answer = productAnswer(guide, products);
  return answer && <p className="text-sm text-muted">{answer}</p>;
}
