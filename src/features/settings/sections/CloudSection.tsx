import { CloudAccessRows } from "./CloudAccessRows";
import { CloudConsent } from "./CloudConsent";
import { CloudOptionRows } from "./CloudOptionRows";
import type { SectionProps } from "./types";

export function CloudSection({ ctx, open }: SectionProps) {
  if (!ctx.settings) return null;
  return (
    <>
      <CloudConsent ctx={ctx} open={open} />
      <CloudAccessRows ctx={ctx} open={open} />
      <CloudOptionRows ctx={ctx} open={open} />
    </>
  );
}
