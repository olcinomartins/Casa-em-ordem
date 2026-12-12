import type { Session } from "./domain";

/** An empty legacy session is not a completed workout. */
export function isSessionComplete(session: Session): boolean {
  return session.workout.exercises.length > 0 && session.sets.length > 0 && session.sets.every(set => set.done);
}
