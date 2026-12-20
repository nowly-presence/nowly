export type AppView = "activity" | "store" | "creator" | "announcements" | "settings" | "advent" | "logs";
export type PersistedAppView = Exclude<AppView, "logs">;