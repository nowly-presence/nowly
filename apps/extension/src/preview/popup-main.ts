import { installMockChrome } from "@/preview/mock-chrome";

await installMockChrome();
await import("@/entrypoints/popup/main");