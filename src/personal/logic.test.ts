import { describe, expect, it } from "vitest";
import { careOccurrences, civilDate, addDays, reviseCare, startSession, sessionVolume, validatePersonal } from "./logic";
import { emptyPersonal, type CarePlan, type CareRoutine, type Workout } from "./domain";
const plan: CarePlan = { name: "Produto informado", category: "Corpo", purpose: "", instructions: "", dose: "", period: "morning", times: ["08:00", "20:00"], frequency: "daily", weekdays: [], intervalDays: 1, start: "2026-11-24", end: "2026-11-30", status: "active", notes: "" };
const routine: CareRoutine = { id: "r", revisions: [{ ...plan, effective: plan.start }] };
describe("rotinas pessoais", () => {
  it("mantém snapshots anteriores e valida extensões opcionais da agenda e esportes", () => {
    const legacy=emptyPersonal("a"); expect(validatePersonal(legacy,"a")).toEqual(legacy);
    expect(()=>validatePersonal({...legacy,tasks:[{id:"invalid"}]},"a")).toThrow();
    expect(()=>validatePersonal({...legacy,sports:[{id:"bad",kind:"tennis",date:"2026-02-30",minutes:0}]},"a")).toThrow();
    expect(validatePersonal({...legacy,sports:[{id:"ok",kind:"tennis",date:"2026-12-06",name:"Registro informado",minutes:30,notes:"",completed:[]}]},"a").sports).toHaveLength(1);
  });
  it("usa data civil de Fortaleza em vez de UTC", () => expect(civilDate(new Date("2026-11-25T01:00:00Z"))).toBe("2026-11-24"));
  it("soma dias atravessando mês e ano", () => expect(addDays("2026-12-31", 1)).toBe("2027-01-01"));
  it("respeita duração e múltiplos horários sem duplicação", () => {
    expect(careOccurrences([routine], "2026-11-24")).toHaveLength(2);
    expect(careOccurrences([routine], "2026-11-23")).toHaveLength(0);
    expect(careOccurrences([routine], "2026-12-01")).toHaveLength(0);
  });
  it("respeita dias específicos e intervalos", () => {
    const weekly = { ...routine, revisions: [{ ...routine.revisions[0], frequency: "weekdays" as const, weekdays: [2] }] };
    expect(careOccurrences([weekly], "2026-11-24")).toHaveLength(2);
    expect(careOccurrences([weekly], "2026-11-25")).toHaveLength(0);
    const interval = { ...routine, revisions: [{ ...routine.revisions[0], frequency: "interval" as const, intervalDays: 3 }] };
    expect(careOccurrences([interval], "2026-11-27")).toHaveLength(2);
    expect(careOccurrences([interval], "2026-11-26")).toHaveLength(0);
  });
  it("edição futura preserva passado e identidade da ocorrência", () => {
    const before = careOccurrences([routine], "2026-11-24")[0];
    const edited = reviseCare(routine, { ...plan, name: "Novo nome" }, "2026-11-25");
    expect(careOccurrences([edited], "2026-11-24")[0]).toEqual(before);
    expect(careOccurrences([edited], "2026-11-25")[0].plan.name).toBe("Novo nome");
  });
  it("pausa e retoma sem apagar a programação passada", () => {
    let edited = reviseCare(routine, { ...plan, status: "paused" }, "2026-11-25");
    expect(careOccurrences([edited], "2026-11-25")).toHaveLength(0);
    edited = reviseCare(edited, plan, "2026-11-27");
    expect(careOccurrences([edited], "2026-11-24")).toHaveLength(2);
    expect(careOccurrences([edited], "2026-11-26")).toHaveLength(0);
    expect(careOccurrences([edited], "2026-11-27")).toHaveLength(2);
  });
  it("sob demanda não entra na agenda e arquivamento preserva passado", () => {
    expect(careOccurrences([{ ...routine, revisions: [{ ...routine.revisions[0], frequency: "demand" }] }], plan.start)).toHaveLength(0);
    expect(careOccurrences([{ ...routine, archivedFrom: "2026-11-25" }], "2026-11-24")).toHaveLength(2);
    expect(careOccurrences([{ ...routine, archivedFrom: "2026-11-25" }], "2026-11-25")).toHaveLength(0);
  });
  it("backup rejeita conta errada e estrutura inválida", () => {
    expect(() => validatePersonal(emptyPersonal("a"), "b")).toThrow();
    expect(() => validatePersonal({ ...emptyPersonal("a"), sessions: [{}] }, "a")).toThrow();
    expect(validatePersonal(emptyPersonal("a"), "a").owner).toBe("a");
  });
});
describe("sessões", () => {
  const workout: Workout = { id: "w", name: "A", muscle: "", weekdays: [2], exercises: [{ id: "e", name: "Remada", muscle: "Costas", sets: 2, reps: 10, load: 20, rest: 60, notes: "" }], notes: "" };
  it("congela ficha e calcula apenas volume efetivo concluído", () => {
    const session = startSession(workout, new Date("2026-11-25T01:00:00Z"));
    workout.name = "Editada";
    expect(session.workout.name).toBe("A");
    expect(session.date).toBe("2026-11-24");
    expect(sessionVolume(session)).toBe(0);
    session.sets[0] = { ...session.sets[0], done: true, reps: 8, load: 25 };
    expect(sessionVolume(session)).toBe(200);
  });
});
