import type { Handler } from "@/background/router/router";
import { runAiCommand } from "@/background/services/builder/host";

export const handleAiCommand: Handler<"AI_COMMAND"> = (payload) => runAiCommand(payload);