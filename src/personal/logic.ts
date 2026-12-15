import { TIME_ZONE, type CarePlan, type CareRoutine, type CareRevision, type CareOccurrence, type PersonalData, type Workout, type Session } from "./domain";
import { validateAgendaTasks } from "./taskLogic";

export function civilDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return ["year", "month", "day"].map(type => parts.find(p => p.type === type)!.value).join("-");
}
export function addDays(date: string, count: number): string {
  const value = new Date(`${date}T12:00:00Z`); value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}
export function planForDate(routine: CareRoutine, date: string): CareRevision | undefined {
  return routine.revisions.filter(r => r.effective <= date).sort((a, b) => b.effective.localeCompare(a.effective))[0];
}
export function reviseCare(routine: CareRoutine, plan: CarePlan, effective: string): CareRoutine {
  return { ...routine, revisions: [...routine.revisions.filter(r => r.effective !== effective), { ...structuredClone(plan), effective }].sort((a, b) => a.effective.localeCompare(b.effective)) };
}
export function careOccurrences(routines: CareRoutine[], date: string): CareOccurrence[] {
  return routines.flatMap(routine => {
    const plan = planForDate(routine, date);
    if (!plan || (routine.archivedFrom && date >= routine.archivedFrom) || plan.status !== "active" || date < plan.start || (plan.end && date > plan.end) || plan.frequency === "demand") return [];
    const day = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (plan.frequency === "weekdays" && !plan.weekdays.includes(day)) return [];
    if (plan.frequency === "interval" && Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${plan.start}T12:00:00Z`)) / 86400000) % plan.intervalDays !== 0) return [];
    return [...new Set(plan.times.length ? plan.times : [""])].sort().map(time => ({ key: `${routine.id}:${date}:${time}`, routineId: routine.id, date, time, plan }));
  });
}
export function isTimedExercise(exercise: {plannedReps?: string}): boolean { return /(^|\s)s(\/|$)/i.test(exercise.plannedReps??""); }
export function startSession(workout: Workout, at = new Date()): Session {
  if(workout.exercises.some(exercise=>exercise.unconfigured?.length)) throw new Error('Configure os campos pendentes dos exercícios antes de começar.');
  return { id: crypto.randomUUID(), workoutId: workout.id, date: civilDate(at), startedAt: at.toISOString(), workout: structuredClone(workout), notes: "", sets: workout.exercises.flatMap(e => Array.from({ length: e.sets }, (_, index) => ({ exerciseId: e.id, index, reps: isTimedExercise(e) ? 0 : e.reps, load: e.load, done: false, ...(isTimedExercise(e) ? {seconds:0} : {}) }))) };
}
export function sessionVolume(session: Session): number { return session.sets.filter(s => s.done && s.seconds === undefined).reduce((sum, s) => sum + s.reps * s.load, 0); }

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string";
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const day = (v: unknown): v is string => str(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;
const instant = (v: unknown) => str(v) && !Number.isNaN(Date.parse(v));
const strings = (v: unknown) => Array.isArray(v) && v.every(str);
const weekdays = (v: unknown) => Array.isArray(v) && v.every(n => num(n) && Number.isInteger(n) && n <= 6);
const attachment = (v: unknown) => v === undefined || (record(v) && str(v.name) && str(v.type) && str(v.data) && v.data.length <= 3_000_000 && /^data:(image\/(png|jpeg|webp|gif)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(v.data));
function validPlan(v: unknown): boolean {
  return record(v) && ["name", "category", "purpose", "instructions", "dose", "notes"].every(k => str(v[k])) && Boolean((v.name as string).trim()) && ["morning", "day", "night"].includes(String(v.period)) && ["daily", "weekdays", "interval", "demand"].includes(String(v.frequency)) && ["active", "paused", "completed"].includes(String(v.status)) && day(v.start) && (v.end === "" || (day(v.end) && v.end >= v.start)) && day(v.effective) && weekdays(v.weekdays) && (v.frequency !== "weekdays" || (v.weekdays as number[]).length > 0) && num(v.intervalDays) && Number.isInteger(v.intervalDays) && v.intervalDays >= 1 && strings(v.times) && (v.times as string[]).every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) && attachment(v.image) && attachment(v.document);
}
function validWorkout(v: unknown): boolean {
  return record(v) && ["id", "name", "muscle", "notes"].every(k => str(v[k])) && Boolean((v.name as string).trim()) && weekdays(v.weekdays) && (v.archived === undefined || typeof v.archived === "boolean") && Array.isArray(v.exercises) && v.exercises.every(e => record(e) && ["id", "name", "muscle", "notes"].every(k => str(e[k])) && Boolean((e.name as string).trim()) && num(e.sets) && Number.isInteger(e.sets) && e.sets >= 1 && e.sets <= 100 && num(e.reps) && Number.isInteger(e.reps) && num(e.load) && num(e.rest) && (e.plannedReps === undefined || str(e.plannedReps)) && (e.equipment === undefined || str(e.equipment)) && (e.combinationId === undefined || (str(e.combinationId) && Boolean(e.combinationId.trim()))) && (e.unconfigured === undefined || Array.isArray(e.unconfigured) && e.unconfigured.every(field=>["sets","reps","load","rest"].includes(String(field)))));
}
export function validatePersonal(value: unknown, owner: string): PersonalData {
  const fail = () => { throw new Error("Dados pessoais incompatíveis, inválidos ou pertencentes a outra conta."); };
  if (!record(value) || value.schemaVersion !== 1 || value.owner !== owner || !num(value.revision) || !Number.isInteger(value.revision) || !strings(value.categories)) return fail();
  for (const key of ["routines", "entries", "workouts", "sessions", "cardio"]) {
    const collection = value[key];
    if (!Array.isArray(collection) || collection.some(v => !record(v) || !str(v.id) || !v.id) || new Set(collection.map(v => (v as {id:string}).id)).size !== collection.length) return fail();
  }
  if (!(value.routines as unknown[]).every(r => record(r) && Array.isArray(r.revisions) && r.revisions.length > 0 && r.revisions.every(validPlan) && (r.archivedFrom === undefined || day(r.archivedFrom)))) return fail();
  if (!(value.workouts as unknown[]).every(validWorkout)) return fail();
  if (!(value.entries as unknown[]).every(e => record(e) && ["routineId", "time", "name", "notes"].every(k => str(e[k])) && day(e.date) && ["done", "skipped"].includes(String(e.status)) && (e.performedAt === "" || instant(e.performedAt)))) return fail();
  if (!(value.sessions as unknown[]).every(s => record(s) && str(s.workoutId) && day(s.date) && instant(s.startedAt) && (s.endedAt === undefined || (instant(s.endedAt) && String(s.endedAt) >= String(s.startedAt))) && (s.restUntil === undefined || instant(s.restUntil)) && str(s.notes) && validWorkout(s.workout) && Array.isArray(s.sets) && s.sets.every(t => record(t) && str(t.exerciseId) && num(t.index) && Number.isInteger(t.index) && num(t.reps) && Number.isInteger(t.reps) && num(t.load) && (t.seconds === undefined || num(t.seconds)) && typeof t.done === "boolean"))) return fail();
  if (!(value.cardio as unknown[]).every(c => record(c) && str(c.activity) && c.activity.trim() && str(c.notes) && day(c.date) && num(c.minutes) && c.minutes > 0 && (c.distance === undefined || (num(c.distance) && c.distance > 0)))) return fail();
  if (value.tasks !== undefined) validateAgendaTasks(value.tasks);
  if (value.trainingDays !== undefined && (!Array.isArray(value.trainingDays) || !value.trainingDays.every(p => record(p) && day(p.date) && (p.kind === "rest" ? p.workoutId === undefined : p.kind === "workout" && str(p.workoutId) && Boolean(p.workoutId.trim()))) || new Set(value.trainingDays.map(p => (p as {date:string}).date)).size !== value.trainingDays.length)) return fail();
  if (value.sports !== undefined) {
    if (!Array.isArray(value.sports) || !value.sports.every(s => record(s) && str(s.id) && s.id && ["tennis", "mobility"].includes(String(s.kind)) && day(s.date) && str(s.name) && s.name.trim() && str(s.notes) && num(s.minutes) && s.minutes > 0 && strings(s.completed) && (s.focus === undefined || strings(s.focus)) && [s.feeling,s.intensity].every(n => n===undefined || (num(n) && n<=10))) || new Set(value.sports.map(s => (s as {id:string}).id)).size !== value.sports.length) return fail();
  }
  return value as unknown as PersonalData;
}
