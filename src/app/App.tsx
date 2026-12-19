import { Island } from "../features/island/Island";
import { SettingsRoot } from "../features/settings/SettingsRoot";

// The settings window loads this same page with ?view=settings.
const isSettings = new URLSearchParams(window.location.search).get("view") === "settings";

export function App() {
  return isSettings ? <SettingsRoot /> : <Island />;
}
