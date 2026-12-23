import { GeneralRows } from "./GeneralRows";
import { ProcessingRows } from "./ProcessingRows";
import { SpeechRows } from "./SpeechRows";
import type { SectionProps } from "./types";

export function DictationSection({ ctx }: SectionProps) {
  return (
    <>
      <GeneralRows ctx={ctx} />
      <SpeechRows ctx={ctx} />
      <ProcessingRows ctx={ctx} />
    </>
  );
}
