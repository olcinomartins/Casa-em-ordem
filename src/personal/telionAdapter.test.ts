import { describe, expect, it } from "vitest";
import { startSession, sessionVolume } from "./logic";
import { emptyPersonal } from "./domain";
import { WORKOUTS } from "./telionCatalog";
import { telionWorkout, importTelionWorkout } from "./telionAdapter";
describe("Télion adapter", () => {
 it("registra tempo real sem converter segundos em volume de repetições", () => {
  const workout=telionWorkout("C");const session=startSession(workout);
  const set=session.sets.find(s=>s.exerciseId==="telion:exercise:prancha")!;
  expect(set.seconds).toBe(0);expect(set.reps).toBe(0);
  set.seconds=25;set.done=true;expect(sessionVolume(session)).toBe(0);
 });
 it("preserva textos e mantém dias e cargas sem escolha automática", () => {
  const result = telionWorkout("A");
  expect(result.weekdays).toEqual([]);
  result.exercises.forEach((item, index) => {
   expect(item.plannedReps).toBe(WORKOUTS.A.exercises[index].reps);
   expect(item.equipment).toBe(WORKOUTS.A.exercises[index].equipment);
   expect(item.notes).toBe(WORKOUTS.A.exercises[index].hint);
   expect(item.reps).toBe(0); expect(item.load).toBe(0);
  });
 });
 it("não duplica nem altera fichas e snapshots existentes", () => {
  const data = emptyPersonal("test");
  const custom = {...telionWorkout("B"), id: "custom"};
  data.workouts.push(custom);
  data.sessions.push(startSession(custom));
  const snapshot = JSON.stringify(data);
  const first = importTelionWorkout(data, telionWorkout("A"));
  expect(JSON.stringify(data)).toBe(snapshot);
  const second = importTelionWorkout(first, telionWorkout("A"));
  expect(second.workouts).toHaveLength(2);
  expect(second.workouts[0]).toEqual(custom);
  expect(second.sessions).toEqual(data.sessions);
  expect(telionWorkout("C").exercises.find(item=>item.id === "telion:exercise:prancha")?.plannedReps).toBe("20–30 s/lado");
 });
});
