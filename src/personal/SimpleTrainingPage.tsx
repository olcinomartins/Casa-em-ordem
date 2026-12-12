import { useEffect, useState } from "react";
import { Check, Play, ArrowLeft, ArrowRight } from "lucide-react";
import type { PersonalData, Session, SetResult, Workout } from "./domain";
import { civilDate, isTimedExercise, startSession } from "./logic";
import { usePersonal } from "./PersonalProvider";
import { SimpleDatePicker } from "./SimpleDatePicker";
import { installWorkoutExamples } from "./workoutExamples";
import { isSessionComplete } from "./trainingProgress";
import "./simple-training.css";

function ResultFields({ result, timed, onDone, disabled }: { result: SetResult; timed: boolean; onDone: (reps: number, load: number, seconds?: number) => void; disabled: boolean }) {
  const [reps, setReps] = useState(String(timed ? result.seconds ?? 0 : result.reps));
  const [load, setLoad] = useState(String(result.load));
  const valid = reps !== "" && load !== "" && Number.isFinite(Number(reps)) && Number(reps) >= 0 && Number.isFinite(Number(load)) && Number(load) >= 0;
  return <div className="simple-set-inputs"><span className="simple-set-number">Série {result.index + 1}</span><label>{timed ? "Segundos" : "Reps"}<input type="number" min="0" step="1" inputMode="numeric" value={reps} onChange={event => setReps(event.target.value)} /></label><label>Kg<input type="number" min="0" step="0.5" inputMode="decimal" value={load} onChange={event => setLoad(event.target.value)} /></label><button className="primary compact-icon" title="Marcar série feita" aria-label={`Marcar série ${result.index + 1} feita`} disabled={disabled || !valid} onClick={() => onDone(timed ? 0 : Math.floor(Number(reps)), Number(load), timed ? Math.floor(Number(reps)) : undefined)}><Check size={18} aria-hidden="true" /></button></div>;
}

export function SimpleTrainingPage({ date, onDateChange }: { date: string; onDateChange: (date: string) => void }) {
  const { data, update, saving } = usePersonal();
  const [error, setError] = useState("");
  const [position, setPosition] = useState<Record<string, number>>({});
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const today = civilDate();
  const active = data.sessions.find(session => !session.endedAt);
  const workouts = data.workouts.filter(workout => !workout.archived);
  const completed = data.sessions.filter(session => session.date === date && session.endedAt);
  const save = async (change: (draft: PersonalData) => void) => {
    setError("");
    try { await update(change); } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível salvar o treino."); }
  };
  const begin = (workout: Workout) => {
    if (date !== today) { setError("Escolha Hoje para começar o treino. Você pode consultar os outros dias."); return; }
    void save(draft => {
      if (draft.sessions.some(session => !session.endedAt)) return;
      const current = draft.workouts.find(item => item.id === workout.id && !item.archived);
      if (!current || !current.exercises.length) throw new Error("Esta ficha não tem exercícios disponíveis.");
      draft.sessions.push(startSession(current));
    });
  };
  const changeSession = (change: (session: Session) => void) => void save(draft => {
    const current = draft.sessions.find(session => session.id === active?.id);
    if (current && !current.endedAt) change(current);
  });
  const firstPending = active?.workout.exercises.findIndex(exercise => active.sets.some(set => set.exerciseId === exercise.id && !set.done)) ?? 0;
  useEffect(() => {
    if (active) setPosition(current => current[active.id] !== undefined ? current : { ...current, [active.id]: Math.max(0, firstPending) });
  }, [active?.id]);
  const index = active ? Math.min(position[active.id] ?? Math.max(0, firstPending), active.workout.exercises.length - 1) : 0;
  const exercise = active?.workout.exercises[index];
  const sets = active?.sets.filter(set => set.exerciseId === exercise?.id) ?? [];
  const nextSet = sets.find(set => !set.done);
  const remaining = active?.restUntil ? Math.max(0, Math.ceil((Date.parse(active.restUntil) - now) / 1000)) : 0;
  const done = active?.sets.filter(set => set.done).length ?? 0;
  const allDone = !!active && isSessionComplete(active);
  return <div className="personal-page simple-training"><header className="telion-page-heading"><p className="telion-eyebrow">Um exercício de cada vez</p><h1>Treino</h1><p>Escolha a ficha, comece e marque cada série.</p></header>
    <SimpleDatePicker date={date} onDateChange={onDateChange} />
    {error && <p role="alert" className="personal-error">{error}</p>}
    {active && active.date !== date && <section className="panel" role="status"><p>Há uma sessão aberta de {active.date.split("-").reverse().join("/")}. As alterações abaixo pertencem a esse treino, mesmo ao consultar outro dia.</p><button onClick={() => onDateChange(active.date)}>Ir para o dia da sessão</button></section>}
    {active && exercise ? <section className="panel simple-active-workout">
      <div className="personal-heading"><div><p className="telion-eyebrow">{active.workout.name}</p><h2>{exercise.name}</h2></div><span className="personal-badge">{index + 1} de {active.workout.exercises.length}</span></div>
      <p>{exercise.sets} séries · {exercise.plannedReps || `${exercise.reps} repetições`} · descanso {exercise.rest}s</p>
      <p className="muted">{sets.filter(set => set.done).length} de {sets.length} séries feitas</p>
      <progress max={active.sets.length || 1} value={done} aria-label="Séries feitas no treino" />
      {remaining > 0 ? <div className="simple-rest" role="timer" aria-label="Descanso"><strong>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</strong><span>Descanso</span><button disabled={saving} onClick={() => changeSession(session => { delete session.restUntil; })}>Pular</button></div> : nextSet ? <ResultFields key={`${active.id}-${exercise.id}-${nextSet.index}`} result={nextSet} timed={isTimedExercise(exercise)} disabled={saving} onDone={(reps, load, seconds) => changeSession(session => {
        const result = session.sets.find(set => set.exerciseId === exercise.id && set.index === nextSet.index);
        if (!result || result.done) return;
        result.done = true; result.reps = reps; result.load = load;
        if (seconds !== undefined) result.seconds = seconds;
        if (exercise.rest > 0) session.restUntil = new Date(Date.now() + exercise.rest * 1000).toISOString();
      })} /> : <p role="status">Exercício concluído ✓</p>}
      <div className="simple-training-actions"><button disabled={index === 0} onClick={() => setPosition(current => ({ ...current, [active.id]: index - 1 }))} aria-label="Exercício anterior" title="Anterior"><ArrowLeft size={18} aria-hidden="true" /></button>{index < active.workout.exercises.length - 1 && <button disabled={!!nextSet || remaining > 0} className="primary" onClick={() => setPosition(current => ({ ...current, [active.id]: index + 1 }))} aria-label="Próximo exercício" title="Próximo"><ArrowRight size={18} aria-hidden="true" /></button>}{allDone && <button className="primary" disabled={saving} onClick={() => changeSession(session => { session.endedAt = new Date().toISOString(); delete session.restUntil; })}>✓ Fim</button>}</div>
      {!allDone && <details><summary>Encerrar antes de terminar</summary><p>As séries feitas ficam salvas. As demais continuarão como não realizadas.</p><button disabled={saving} onClick={() => changeSession(session => { session.endedAt = new Date().toISOString(); delete session.restUntil; })}>Encerrar sessão incompleta</button></details>}
      <p className="muted">{done} de {active.sets.length} séries feitas · salvo</p>
    </section> : active ? <section className="panel"><h2>{active.workout.name}</h2><p>Esta sessão antiga não tem exercícios disponíveis. Encerre para poder começar outra ficha. Os registros existentes serão preservados.</p><button disabled={saving} onClick={() => changeSession(session => { session.endedAt = new Date().toISOString(); delete session.restUntil; })}>Encerrar sessão sem exercícios</button></section> : <>
      <section className="panel"><h2>Qual é o treino de hoje?</h2>{!workouts.length && <p>Comece com as quatro fichas de exemplo abaixo.</p>}<div className="simple-workout-list">{workouts.map(workout => <article key={workout.id}><div><h3>{workout.name}</h3><p className="muted">{workout.exercises.length} exercícios · {workout.muscle}</p><details><summary>Exercícios</summary><ol>{workout.exercises.map(exercise => <li key={exercise.id}>{exercise.name} · {exercise.sets} × {exercise.plannedReps || exercise.reps}</li>)}</ol></details></div><button className="primary compact-icon" title="Começar" aria-label={`Começar ${workout.name}`} disabled={saving || date !== today || !workout.exercises.length} onClick={() => begin(workout)}><Play size={18} aria-hidden="true" /></button></article>)}</div>{date !== today && <p className="muted">Para começar uma sessão, selecione Hoje.</p>}</section>
      <section className="panel"><h2>Fichas prontas para testar</h2><p>Peito e ombro + abdominal · Costas + abdominal · Bíceps e tríceps · Pernas.</p><p className="muted">Exemplos editáveis, com 3 séries de 10 e 60s de descanso apenas para testar. Informe sua carga ao fazer cada série e ajuste a ficha nas opções avançadas conforme seu treino. A divisão não impõe dias da semana.</p><button disabled={saving} onClick={() => void save(installWorkoutExamples)}>Adicionar exemplos à minha lista</button></section>
    </>}
    <section className="panel"><h2>Registro do dia</h2>{completed.length ? completed.map(session => <p key={session.id}>{isSessionComplete(session) ? "✓" : "Encerrado"} {session.workout.name} · {session.sets.filter(set => set.done).length}/{session.sets.length} séries feitas</p>) : <p className="muted">Nenhuma sessão finalizada neste dia.</p>}</section>
  </div>;
}
