import type { Exercise, ExerciseField } from './domain';
export const isConfigured = (exercise: Exercise) => !exercise.unconfigured?.length;
export const fieldValue = (exercise: Exercise, field: ExerciseField) => exercise.unconfigured?.includes(field) ? '' : exercise[field];
export function configureField(exercise: Exercise, field: ExerciseField, value: string): Exercise {
  const pending = new Set(exercise.unconfigured ?? []);
  if(value==='') pending.add(field); else pending.delete(field);
  const next={...exercise,[field]:value===''?(field==='sets'?1:0):Number(value)};
  if(pending.size) next.unconfigured=[...pending]; else delete next.unconfigured;
  return next;
}
