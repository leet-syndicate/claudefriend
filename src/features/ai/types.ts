export interface Speed {
  readonly tokensPerSecond: number;
  readonly ms: number;
}

export interface AiModel {
  readonly id: string;
  readonly kind: "text" | "speech";
  readonly name: string;
  readonly note: string;
  /** Download size in bytes. */
  readonly size: number;
  readonly installed: boolean;
  /** Why this model suits this computer; null for the others. */
  readonly recommended: string | null;
  /** How fast it last ran here; null until it has. */
  readonly speed: Speed | null;
}

export interface Download {
  readonly id: string;
  readonly done: number;
  readonly total: number;
}

export interface CloudSettings {
  readonly enabled: boolean;
  readonly provider: "anthropic" | "openai" | "openrouter" | "groq" | "custom";
  readonly url: string;
  readonly model: string;
  /** The address the user agreed to send text to. */
  readonly consentUrl: string;
  readonly edit: boolean;
  readonly compress: boolean;
  readonly tokenUse: "save" | "balanced" | "full";
  readonly monthlyLimit: number;
}

export interface AiSettings {
  readonly speechModel: string;
  readonly compress: boolean;
  readonly compressModel: string;
  /** Minutes until listening stops by itself; 0 = never. */
  readonly limitMinutes: number;
  readonly cloud: CloudSettings;
}

export interface CloudStatus {
  readonly url: string | null;
  readonly hasKey: boolean;
  readonly usedThisMonth: number;
}
