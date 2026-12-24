import { CopyValue } from "@/components/ui/copy-value";
import { providerQuestion } from "@/lib/open-items";
import type { Guide } from "@/types/guide";

/** The next step when we could not tell whether approval is needed. */
export function AskProvider({ guide }: { guide: Guide }) {
  const question = providerQuestion(guide);
  if (!question) return null;
  return (
    <div id="ask-provider" className="mb-6 scroll-mt-6">
      <h3 className="font-semibold">Next step: ask {guide.appName}</h3>
      <p className="mt-1 mb-3 text-muted">
        We could not confirm whether approval is needed for every way other people connect. Send this to{" "}
        {guide.appName}&apos;s developer support before you plan a launch.
      </p>
      <CopyValue label={`Question for ${guide.appName}`} value={question} />
    </div>
  );
}
