import { ModelRow } from "../../ai/components/ModelRow";
import type { AiModel } from "../../ai/types";
import type { Ctx } from "./types";

interface ModelListProps {
  ctx: Ctx;
  kind: AiModel["kind"];
  chosen: string;
  onUse: (id: string) => void;
}

export function ModelList({ ctx, kind, chosen, onUse }: ModelListProps) {
  const { ai } = ctx;
  const models = ai.models.filter((m) => m.kind === kind);
  // Same rule as the app: the chosen model if installed, otherwise any installed one.
  const installed = models.filter((m) => m.installed);
  const active = installed.find((m) => m.id === chosen) ?? installed[0];
  return models.map((model) => (
    <ModelRow
      key={model.id}
      model={model}
      active={model.id === active?.id}
      download={ai.downloads[model.id] ?? null}
      testing={ai.testing === model.id}
      result={ai.results[model.id]}
      onDownload={() => ai.start(model.id)}
      onCancel={() => void ai.cancel(model.id)}
      onUse={() => onUse(model.id)}
      onRemove={() => ai.remove(model.id)}
      onTest={() => ai.test(model.id)}
    />
  ));
}
