export const TIME_ZONE = "America/Fortaleza";
import type { AgendaTask } from "./taskDomain";
export type Period = "morning" | "day" | "night";
export const periods: Record<Period, string> = { morning: "Manhã", day: "Durante o dia", night: "Noite" };
export const initialCategories = ["Voz e comunicação", "Rosto e pele", "Cabelo e couro cabeludo", "Oração e Bíblia", "Amizade e serviço", "Leitura e desenvolvimento", "Corpo", "Medicamentos", "Vitaminas e suplementos", "Tratamentos eventuais"];
export interface Attachment { name: string; type: string; data: string }
export interface CarePlan {
  name: string; category: string; purpose: string; instructions: string; dose: string;
  period: Period; times: string[]; frequency: "daily" | "weekdays" | "interval" | "demand";
  weekdays: number[]; intervalDays: number; start: string; end: string;
  status: "active" | "paused" | "completed"; notes: string;
  image?: Attachment; document?: Attachment;
}
export interface CareRevision extends CarePlan { effective: string }
export interface CareRoutine { id: string; revisions: CareRevision[]; archivedFrom?: string }
export interface CareOccurrence { key: string; routineId: string; date: string; time: string; plan: CareRevision }
export interface CareEntry {
  id: string; routineId: string; date: string; time: string; name: string;
  status: "done" | "skipped"; performedAt: string; notes: string;
}
export type ExerciseField = 'sets' | 'reps' | 'load' | 'rest';
export interface Exercise { id: string; name: string; muscle: string; sets: number; reps: number; load: number; rest: number; notes: string; plannedReps?: string; equipment?: string; combinationId?: string; unconfigured?: ExerciseField[] }
export interface Workout { id: string; name: string; muscle: string; weekdays: number[]; exercises: Exercise[]; notes: string; archived?: boolean }
export interface SetResult { exerciseId: string; index: number; reps: number; load: number; done: boolean; seconds?: number }
export interface Session { id: string; workoutId: string; date: string; startedAt: string; endedAt?: string; workout: Workout; sets: SetResult[]; notes: string; restUntil?: string }
export interface Cardio { id: string; date: string; activity: string; minutes: number; distance?: number; notes: string }
export type TrainingDayPlan = { date: string; kind: "workout"; workoutId: string } | { date: string; kind: "rest"; workoutId?: never };
export interface SportEntry { id: string; kind: "tennis" | "mobility"; date: string; name: string; minutes: number; notes: string; completed: string[]; feeling?: number; intensity?: number; focus?: string[] }
export interface PersonalData {
  schemaVersion: 1; owner: string; revision: number; categories: string[];
  routines: CareRoutine[]; entries: CareEntry[]; workouts: Workout[]; sessions: Session[]; cardio: Cardio[];
  tasks?: AgendaTask[]; sports?: SportEntry[]; trainingDays?: TrainingDayPlan[];
}
export const emptyPersonal = (owner: string): PersonalData => ({ schemaVersion: 1, owner, revision: 0, categories: [...initialCategories], routines: [], entries: [], workouts: [], sessions: [], cardio: [] });
