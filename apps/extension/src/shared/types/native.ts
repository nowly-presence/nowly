export type DiscordProfileSnapshot = {
  id: string;
  username: string;
  globalName?: string;
  avatar?: string;
};

export const NATIVE_ERROR_CODES = { discordIpcAccessDenied: "DISCORD_IPC_ACCESS_DENIED" } as const;

export type NativeErrorCode = (typeof NATIVE_ERROR_CODES)[keyof typeof NATIVE_ERROR_CODES];

export type PresencePayload = {
  name?: string;
  details?: string;
  state?: string;
  detailsUrl?: string;
  stateUrl?: string;
  startTime?: number;
  endTime?: number;
  largeImage?: string;
  largeText?: string;
  smallImage?: string;
  smallText?: string;
  type?: number;
  statusDisplayType?: 0 | 1 | 2;
  buttons?: {
    label: string;
    url: string;
  }[];
};

export type NativeActivity = {
  appId: string;
  presence: PresencePayload;
};

export type NativeAiTool = {
  name: string;
  description: string;
  scope: string;
  schema: unknown;
};

export type NativeMessage = {
  account?: string;
} & (
  | {
      type: "PING";
    }
  | {
      type: "SET_ACTIVITY";
      presence: PresencePayload;
    }
  | {
      type: "SET_ACTIVITIES";
      activities: NativeActivity[];
    }
  | {
      type: "CLEAR_ACTIVITY";
    }
  | {
      type: "AI_START";
      ai: {
        port: number;
        token: string;
      };
    }
  | {
      type: "AI_STOP";
      ai: Record<string, never>;
    }
  | {
      type: "AI_CATALOG";
      ai: {
        tools: NativeAiTool[];
      };
    }
  | {
      type: "AI_SCOPES";
      ai: {
        scopes: Record<string, boolean> | null;
      };
    }
  | {
      type: "AI_RESULT";
      ai: {
        callId: string;
        ok: boolean;
        summary?: string;
        image?: string;
        data?: unknown;
        error?: string;
      };
    }
);

export type NativeResponse = {
  type: "PONG";
  connected: boolean;
  status: string;
  version?: string;
  latestVersion?: string;
  updateAvailable?: boolean;
  discordConnected?: boolean;
  code?: NativeErrorCode;
  profile?: DiscordProfileSnapshot | null;
  accounts?: DiscordProfileSnapshot[];
  multiActivity?: boolean;
} | {
  type: "CONNECTED";
  version?: string;
  multiActivity?: boolean;
} | {
  type: "OK";
} | {
  type: "ERROR";
  error: string;
  code?: NativeErrorCode;
  failedAppIds?: string[];
} | {
  type: "AI_STATE";
  ai: {
    running?: boolean;
    port?: number;
    error?: string;
  };
} | {
  type: "AI_CLIENT";
  ai: {
    client: string;
  };
} | {
  type: "AI_CALL";
  ai: {
    callId: string;
    tool: string;
    input?: unknown;
  };
};

export const isNativeErrorCode = (message: NativeResponse, code: NativeErrorCode): boolean => "code" in message && message.code === code;

export type NativeStatus = {
  connected: boolean;
  status: string;
  version?: string;
  latestVersion?: string;
  updateAvailable?: boolean;
  discordConnected?: boolean;
  code?: NativeErrorCode;
  codePrompted?: boolean;
};

export type UserScriptsStatus = {
  enabled: boolean;
  reason?: string;
  requiresUserToggle?: boolean;
};