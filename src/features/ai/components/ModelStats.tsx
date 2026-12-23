import type { AiModel, Speed } from "../types";

interface ModelStatsProps {
  model: AiModel;
  result: Speed | undefined;
}

/** How fast the model ran on this PC. */
export function ModelStats({ model, result }: ModelStatsProps) {
  const speed = result ?? model.speed;
  if (!speed) return null;
  return (
    <div className="mt-1 text-xs text-white/60">
      {Math.round(speed.tokensPerSecond)} tokens/s · last reply in{" "}
      {(speed.ms / 1000).toFixed(1)} s
    </div>
  );
}
