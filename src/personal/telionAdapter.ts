import type { PersonalData, Workout } from "./domain";
import { WORKOUTS, TELION_SOURCE, type WorkoutId } from "./telionCatalog";
export function telionWorkout(id: WorkoutId): Workout {
 const source = WORKOUTS[id];
 return { id: `telion:workout:${id}`, name: `Télion ${id} · ${source.name}`, muscle: source.subtitle, weekdays: [],
 notes: `${source.focus}\n${source.note}\nFonte: ${TELION_SOURCE}. Observações originais do amigo; revise para sua rotina.`,
 exercises: source.exercises.map(item => ({ id: `telion:exercise:${item.id}`, name: item.name, muscle: item.category,
 sets: item.sets, reps: /^\d+$/.test(item.reps) ? Number(item.reps) : 0, plannedReps: item.reps,
 load: 0, rest: 0, equipment: item.equipment, notes: item.hint ?? "" })) };
}
export function importTelionWorkout(data: PersonalData, preview: Workout): PersonalData {
 const copy = structuredClone(data);
 if (!copy.workouts.some(item => item.id === preview.id)) copy.workouts.push(structuredClone(preview));
 return copy;
}
