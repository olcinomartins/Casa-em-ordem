import type { Exercise, Session, Workout } from './domain';

// Prefer the current prescription; historical snapshots remain untouched.
export function exerciseLibrary(workouts: Workout[], sessions: Session[]): Exercise[] {
  const byId = new Map<string, Exercise>();
  const historical = [...sessions].sort((a,b) => a.startedAt.localeCompare(b.startedAt));
  for (const session of historical) for (const exercise of session.workout.exercises) byId.set(exercise.id, exercise);
  for (const workout of [...workouts.filter(item=>item.archived), ...workouts.filter(item=>!item.archived)]) {
    for (const exercise of workout.exercises) byId.set(exercise.id, exercise);
  }
  return [...byId.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}

export function copyLibraryExercise(exercise: Exercise): Exercise {
  const copy = structuredClone(exercise);
  delete copy.combinationId;
  return copy;
}
