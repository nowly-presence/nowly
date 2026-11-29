export type AppView = "activity" | "store" | "custom" | "creator" | "announcements" | "settings" | "advent" | "logs";
export type PersistedAppView = Exclude<AppView, "logs">;