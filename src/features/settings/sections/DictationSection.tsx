import { GeneralRows } from "./GeneralRows";
import { ProcessingRows } from "./ProcessingRows";
import { SpeechRows } from "./SpeechRows";
import { TextRows } from "./TextRows";
import type { SectionProps } from "./types";

export function DictationSection({ ctx, open }: SectionProps) {
  return (
    <>
      <GeneralRows ctx={ctx} open={open} />
      <SpeechRows ctx={ctx} open={open} />
      <TextRows ctx={ctx} open={open} />
      <ProcessingRows ctx={ctx} open={open} />
    </>
  );
}
