export type TaskWorkspace = "personal" | "terum" | "mari";
export const taskWorkspaces: Record<TaskWorkspace, string> = {personal: "Pessoal e casa", terum: "TERUM", mari: "Projeto da Mari"};
export interface AgendaTask {
  id: string; title: string; notes: string; workspace: TaskWorkspace; project: string;
  assignee: string; status: "todo" | "doing" | "waiting" | "done"; priority: 1 | 2 | 3;
  scheduledDate?: string; time?: string; endTime?: string; dueDate?: string; dueNote?: string;
  blockedBy?: string[]; completedDates?: string[]; archived?: boolean; sourceKey?: string;
  recurrence?: { kind: "weekly" | "interval"; start: string; end?: string; weekdays: number[]; intervalDays: number };
}
