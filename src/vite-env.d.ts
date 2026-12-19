/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dev only: "1" pretends an update is available (see `pnpm preview:update`). */
  readonly VITE_FAKE_UPDATE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
