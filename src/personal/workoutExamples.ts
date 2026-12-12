import type { PersonalData, Workout } from "./domain";

const sheet = (key: string, name: string, muscle: string, names: string[]): Workout => ({
  id: `simple-demo-${key}`, name, muscle, weekdays: [],
  notes: "Exemplo editável para testar o aplicativo. Séries, repetições e descanso são demonstrativos; ajuste sua ficha nas opções avançadas. A carga começa em zero para você informar a utilizada.",
  exercises: names.map((name, index) => ({ id: `simple-demo-${key}-${index}`, name, muscle, sets: 3, reps: 10, load: 0, rest: 60, notes: "Valor de teste; ajuste conforme sua ficha." })),
});

export const workoutExamples: Workout[] = [
  sheet("chest", "A · Peito e ombro", "Peito, ombro e abdômen", ["Supino reto", "Supino inclinado", "Crucifixo", "Crossover", "Elevação lateral", "Abdominal no solo"]),
  sheet("back", "B · Costas", "Costas e abdômen", ["Puxada frontal", "Remada baixa", "Remada unilateral", "Pulldown", "Abdominal no solo"]),
  sheet("arms", "C · Braços", "Bíceps e tríceps", ["Rosca direta", "Rosca alternada", "Tríceps na polia", "Tríceps corda"]),
  sheet("legs", "D · Pernas", "Pernas", ["Agachamento", "Leg press", "Cadeira extensora", "Mesa flexora", "Elevação de panturrilha"]),
];

/** Adds missing examples only. Existing edits and archives always win. */
export function installWorkoutExamples(draft: PersonalData) {
  for (const example of workoutExamples) if (!draft.workouts.some(workout => workout.id === example.id)) draft.workouts.push(structuredClone(example));
}
