import { describe, expect, it } from "vitest";
import { startSession } from "./logic";
import { workoutExamples } from "./workoutExamples";
import { isSessionComplete } from "./trainingProgress";

describe("workout completion", () => {
  it("requires all series to be marked, including the final exercise", () => {
    const session = startSession(workoutExamples[0]);
    session.sets.slice(0, -1).forEach(set => { set.done = true; });
    expect(isSessionComplete(session)).toBe(false);
    session.sets.at(-1)!.done = true;
    expect(isSessionComplete(session)).toBe(true);
  });
  it("does not count an empty legacy session as a completed workout", () => {
    const session = startSession(workoutExamples[0]);
    session.sets = [];
    expect(isSessionComplete(session)).toBe(false);
    session.workout.exercises = [];
    expect(isSessionComplete(session)).toBe(false);
  });
});
