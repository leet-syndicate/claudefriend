export type DictationState =
  | { readonly state: "idle" }
  | { readonly state: "listening" }
  | { readonly state: "transcribing" }
  | { readonly state: "error"; readonly message: string };

export const IDLE: DictationState = { state: "idle" };
