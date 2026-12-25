import Link from "next/link";
import { link } from "@/components/ui/box";
import { TIMES_LINK } from "@/lib/effort";

/** Said beside every setup time. */
export const EstimateNote = () => (
  <Link href={TIMES_LINK} className={link}>
    Starting estimate, not measured
  </Link>
);
