import type { ReactNode } from "react";
export interface PersonalSyncNotice {
  label: string;
  error: string;
  busy: boolean;
  retry: () => void;
  tools: ReactNode;
}
