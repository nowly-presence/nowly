import type { ReactNode } from "react";

export type CreateTabActivities = {
  ready: boolean;
  count: number;
  canCreate: boolean;
  rows: ReactNode;
  overlays: ReactNode;
  onNew: () => void;
  onImport: (file: File) => void;
};