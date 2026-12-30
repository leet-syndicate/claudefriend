import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { WeatherRows } from "./WeatherRows";
import type { SectionProps } from "./types";

const COLLAPSE_OPTIONS = [
  { value: "0", label: "Never" },
  { value: "10", label: "10 s" },
  { value: "30", label: "30 s" },
  { value: "60", label: "1 min" },
] as const;

export function IslandSection({ ctx }: SectionProps) {
  const i = ctx.settings?.island;
  const { updateIsland } = ctx;
  if (!i) return null;
  return (
    <>
      <SettingRow
        title="Animation"
        description="Show Claude's animation when the island is open."
      >
        <Toggle
          label="Animation"
          checked={i.showAnimation}
          onChange={(showAnimation) => updateIsland({ showAnimation })}
        />
      </SettingRow>
      <SettingRow
        title="Usage limits"
        description="Show your Claude usage bars when the island is open."
      >
        <Toggle
          label="Usage limits"
          checked={i.showUsage}
          onChange={(showUsage) => updateIsland({ showUsage })}
        />
      </SettingRow>
      <SettingRow
        title="Collapse automatically"
        description="Close the island by itself some time after you opened it."
      >
        <SegmentedControl
          label="Collapse automatically"
          value={String(i.autoCollapseSeconds)}
          options={COLLAPSE_OPTIONS}
          onChange={(v) => updateIsland({ autoCollapseSeconds: Number(v) })}
        />
      </SettingRow>
      <WeatherRows ctx={ctx} />
      <p className="mt-3 text-xs text-white/35">
        Changes apply the next time the island opens.
      </p>
    </>
  );
}
