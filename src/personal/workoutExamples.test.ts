import { describe, expect, it } from "vitest";
import { emptyPersonal } from "./domain";
import { installWorkoutExamples, workoutExamples } from "./workoutExamples";
import { startSession, validatePersonal } from "./logic";

describe("simple workout examples", () => {
  it("installs once and preserves edited and archived sheets", () => {
    const data = emptyPersonal("test");
    installWorkoutExamples(data);
    data.workouts[0].name = "Minha ficha";
    data.workouts[0].archived = true;
    installWorkoutExamples(data);
    expect(data.workouts).toHaveLength(4);
    expect(data.workouts[0].name).toBe("Minha ficha");
    expect(data.workouts[0].archived).toBe(true);
    expect(workoutExamples[0].name).not.toBe("Minha ficha");
    expect(() => validatePersonal(data, "test")).not.toThrow();
  });
  it("starts with no completed sets and no invented weight", () => {
    for (const workout of workoutExamples) {
      const session = startSession(workout);
      expect(session.sets).toHaveLength(workout.exercises.length * 3);
      expect(session.sets.every(set => !set.done && set.load === 0)).toBe(true);
    }
  });
});
