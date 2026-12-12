import type { Exercise, PersonalData, Session, Workout } from "./domain";
import { isSessionComplete } from "./trainingProgress";

export function dayTrainingProgress(data: Pick<PersonalData, "trainingDays" | "sessions">, date: string) {
  const plan = data.trainingDays?.find(item => item.date === date);
  const sessions = data.sessions.filter(session => session.date === date);
  return { expected: plan?.kind === "workout" || sessions.length > 0, complete: sessions.some(session => session.endedAt && isSessionComplete(session)) };
}

/** Suggest without creating a plan or a session; partial sessions do not advance the rotation. */
export function suggestedWorkout(workouts: Workout[], sessions: Session[], date: string): Workout | undefined {
  const available = workouts.filter(workout => !workout.archived);
  const latest = sessions.filter(session => session.date <= date && session.endedAt && isSessionComplete(session)).sort((a, b) => b.endedAt!.localeCompare(a.endedAt!))[0];
  const index = available.findIndex(workout => workout.id === latest?.workoutId);
  return available[(index + 1) % available.length];
}

export function exerciseHistory(sessions: Session[], exercise: Exercise, excludingId?: string): Session[] {
  return sessions.filter(session => session.id !== excludingId && session.sets.some(set => set.done && session.workout.exercises.some(item => item.id === set.exerciseId && (item.id === exercise.id || item.name.trim().toLocaleLowerCase() === exercise.name.trim().toLocaleLowerCase())))).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function historySets(session: Session, exercise: Exercise) {
  const ids = session.workout.exercises.filter(item => item.id === exercise.id || item.name.trim().toLocaleLowerCase() === exercise.name.trim().toLocaleLowerCase()).map(item => item.id);
  return session.sets.filter(set => set.done && ids.includes(set.exerciseId));
}
export function prescribedSeconds(exercise: Exercise): number {
  const seconds = exercise.plannedReps?.match(/(\d+(?:[.,]\d+)?)\s*s(?:\/|\s|$)/i)?.[1];
  return seconds ? Math.floor(Number(seconds.replace(',', '.'))) : exercise.reps;
}

/** Completing one set is independent of navigation and a running rest timer. */
export function recordTrainingSet(session: Session, result: import('./domain').SetResult, rest: number, at = new Date()): void {
  const target = session.sets.find(set => set.exerciseId === result.exerciseId && set.index === result.index);
  if (!target) return;
  const wasDone = target.done;
  Object.assign(target, result);
  if (!wasDone && rest > 0) session.restUntil = new Date(at.getTime() + rest * 1000).toISOString();
}
