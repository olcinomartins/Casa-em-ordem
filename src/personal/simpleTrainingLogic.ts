import type { Exercise, PersonalData, Session, Workout } from "./domain";
import { isSessionComplete } from "./trainingProgress";
import { addDays } from "./logic";

export function completedWorkoutCounts(workouts: Workout[], sessions: Session[], date: string) {
  const start = addDays(date, -6);
  return workouts.filter(workout => !workout.archived).map(workout => ({workout, count:sessions.filter(session => session.workoutId === workout.id && session.date >= start && session.date <= date && session.endedAt && isSessionComplete(session)).length}));
}

export function workoutGroups(workout: Pick<Workout,"exercises">): {id:string;exercises:Exercise[]}[] {
  const groups = new Map<string, {id:string;exercises:Exercise[]}>();
  for (const exercise of workout.exercises) {
    const id = exercise.combinationId ? `combination:${exercise.combinationId}` : `exercise:${exercise.id}`;
    if (!groups.has(id)) groups.set(id, {id,exercises:[]});
    groups.get(id)!.exercises.push(exercise);
  }
  return [...groups.values()];
}

export function moveWorkoutGroup(exercises: Exercise[], index: number, direction: -1 | 1): Exercise[] {
  const groups = workoutGroups({exercises});
  const position = groups.findIndex(group => group.exercises.some(item => item.id === exercises[index]?.id));
  const target = position + direction;
  if (position < 0 || target < 0 || target >= groups.length) return exercises;
  [groups[position],groups[target]] = [groups[target],groups[position]];
  return groups.flatMap(group => group.exercises);
}

/** Editor links adjacent exercises; breaking a link keeps the remaining links intact. */
export function setCombinedWithPrevious(exercises: Exercise[], index: number, enabled: boolean, createId: () => string = () => crypto.randomUUID()): Exercise[] {
  if (index <= 0 || index >= exercises.length) return exercises;
  const current = exercises[index], previous = exercises[index - 1];
  if (!enabled) {
    if (!current.combinationId || current.combinationId !== previous.combinationId) return exercises;
    let end = index;
    while (end + 1 < exercises.length && exercises[end + 1].combinationId === current.combinationId) end++;
    const newId = end > index ? createId() : undefined;
    return exercises.map((item, i) => {
      if (i < index || i > end) return item;
      const copy = {...item};
      if (newId) copy.combinationId = newId; else delete copy.combinationId;
      return copy;
    });
  }
  let start = index - 1, end = index;
  while (start > 0 && previous.combinationId && exercises[start - 1].combinationId === previous.combinationId) start--;
  while (end + 1 < exercises.length && current.combinationId && exercises[end + 1].combinationId === current.combinationId) end++;
  const combinationId = previous.combinationId || createId();
  return exercises.map((item, i) => i >= start && i <= end ? {...item,combinationId,sets:previous.sets,rest:previous.rest} : item);
}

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
  const exercise = session.workout.exercises.find(item => item.id === target.exerciseId);
  const members = exercise?.combinationId ? session.workout.exercises.filter(item => item.combinationId === exercise.combinationId) : exercise ? [exercise] : [];
  const participants = members.filter(item => item.sets > target.index);
  const roundComplete = () => participants.length > 0 && participants.every(item => session.sets.some(set => set.exerciseId === item.id && set.index === target.index && set.done));
  const wasDone = target.done;
  const wasComplete = roundComplete();
  Object.assign(target, result);
  const duration = exercise?.combinationId ? Math.max(...members.map(item => item.rest)) : rest;
  if (!wasDone && target.done && !wasComplete && (members.length ? roundComplete() : true) && duration > 0) session.restUntil = new Date(at.getTime() + duration * 1000).toISOString();
}
