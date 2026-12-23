import type { SectionProps } from "./types";

/** Nothing is sent until the user agrees to exactly this, for exactly this address. */
export function CloudConsent({ ctx }: SectionProps) {
  const c = ctx.settings?.dictation.ai.cloud;
  const url = ctx.cloud.status.url;
  if (!c) return null;
  const { agreed } = ctx.cloud;
  const set = (enabled: boolean) =>
    ctx.updateAi({ cloud: { ...c, enabled, consentUrl: enabled ? (url ?? "") : "" } });
  return (
    <div className="rounded-xl border border-white/10 bg-black p-4 text-xs text-white/60">
      <div className="text-sm text-white">
        {agreed ? "Cloud processing is on" : "Cloud processing is off"}
      </div>
      <p className="mt-2">
        When on, the <b>text</b> of your dictations (and your developer vocabulary) is
        sent over the internet to <b>{url ?? "the address you enter"}</b>, which handles
        it under its own terms and may charge you for it. Your <b>audio never leaves</b>{" "}
        this PC: speech recognition stays local.
      </p>
      <button
        type="button"
        disabled={!url}
        onClick={() => set(!agreed)}
        className="mt-3 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white outline-none hover:bg-white/10 focus-visible:border-claude disabled:opacity-40"
      >
        {agreed ? "Turn off" : "I agree, turn it on"}
      </button>
    </div>
  );
}
