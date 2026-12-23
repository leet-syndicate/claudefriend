/** Shown above greyed-out AI settings until a model is downloaded. */
export function AiNotice({ open }: { open: (section: string) => void }) {
  return (
    <p className="mt-3 text-xs text-white/60">
      These need an AI model on your PC, or the optional cloud.{" "}
      <button
        type="button"
        onClick={() => open("models")}
        className="text-claude underline outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        Download a model first
      </button>
    </p>
  );
}
