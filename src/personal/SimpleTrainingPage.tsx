import { useEffect, useState } from "react";
import { Check, ArrowLeft, ArrowRight } from "lucide-react";
import type { PersonalData, Session, SetResult, Workout } from "./domain";
import { civilDate, isTimedExercise, startSession } from "./logic";
import { usePersonal } from "./PersonalProvider";
import { installWorkoutExamples } from "./workoutExamples";
import { isSessionComplete } from "./trainingProgress";
import { exerciseHistory, historySets, prescribedSeconds, recordTrainingSet, suggestedWorkout } from "./simpleTrainingLogic";
import "./simple-training.css";

function SetRow({ result, timed, saving, onSave }: { result: SetResult; timed: boolean; saving: boolean; onSave: (result: SetResult) => void }) {
  const [load, setLoad] = useState(String(result.load));
  const [correcting, setCorrecting] = useState(false);
  const [amount, setAmount] = useState(String(timed ? result.seconds ?? 0 : result.reps));
  const valid = load !== "" && amount !== "" && Number.isFinite(+load) && +load >= 0 && Number.isFinite(+amount) && +amount >= 0;
  return <div className={`simple-set-inputs ${result.done ? "is-done" : ""}`}><span className="simple-set-number">{result.index + 1}<small>{result.done ? "Feita" : "Pendente"}</small></span><label>Carga · kg<input aria-label={`Carga da série ${result.index + 1}`} type="number" inputMode="decimal" min="0" step="0.5" value={load} onChange={e => setLoad(e.target.value)} /></label><div className="simple-set-amount">{!correcting ? <button className="simple-correct-reps" title="Corrigir resultado real" onClick={() => setCorrecting(true)}>{amount}{timed ? "s" : " reps"}<small>Ajustar</small></button> : <label>{timed ? "Segundos" : "Reps"}<input aria-label={`${timed ? "Segundos" : "Repetições"} da série ${result.index + 1}`} type="number" inputMode="numeric" min="0" step="1" value={amount} onChange={e => setAmount(e.target.value)} /></label>}</div><button className={result.done ? "" : "primary"} disabled={saving || !valid} aria-label={`${result.done ? "Atualizar" : "Concluir"} série ${result.index + 1}`} title={result.done ? "Salvar correção" : "Concluir série"} onClick={() => onSave({ ...result, load: +load, reps: timed ? 0 : Math.floor(+amount), ...(timed ? { seconds: Math.floor(+amount) } : {}), done: true })}><Check size={18} /></button></div>;
}

function WorkoutEditor({ workout, saving, onSave, onCancel }: { workout: Workout; saving: boolean; onSave: (workout: Workout) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(() => ({ ...structuredClone(workout), exercises: workout.exercises.map(exercise => ({ ...structuredClone(exercise), reps: isTimedExercise(exercise) ? prescribedSeconds(exercise) : exercise.reps })) }));
  const valid = draft.name.trim() && draft.exercises.length && draft.exercises.every(e => e.name.trim() && Number.isInteger(e.sets) && e.sets >= 1 && e.sets <= 100 && Number.isInteger(e.reps) && e.reps >= 0 && Number.isFinite(e.rest) && e.rest >= 0);
  return <section className="panel simple-workout-editor"><h2>Editar ficha</h2><label>Nome da ficha<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>{draft.exercises.map((exercise, index) => <fieldset key={exercise.id}><legend>Exercício {index + 1}</legend><label>Nome<input value={exercise.name} onChange={event => setDraft({ ...draft, exercises: draft.exercises.map((item, i) => i === index ? { ...item, name: event.target.value } : item) })} /></label><div className="simple-preset-fields">{([['sets', 'Séries'], ['reps', isTimedExercise(exercise) ? 'Segundos' : 'Reps'], ['rest', 'Descanso · s']] as const).map(([key, label]) => <label key={key}>{label}<input type="number" min={key === 'sets' ? 1 : 0} max={key === 'sets' ? 100 : undefined} step="1" value={exercise[key]} onChange={event => setDraft({ ...draft, exercises: draft.exercises.map((item, i) => i === index ? { ...item, [key]: Number(event.target.value), ...(key === 'reps' ? { plannedReps: isTimedExercise(item) ? `${event.target.value} s` : undefined } : {}) } : item) })} /></label>)}</div><button onClick={() => setDraft({ ...draft, exercises: draft.exercises.filter(item => item.id !== exercise.id) })}>Remover exercício</button></fieldset>)}<div className="simple-training-actions"><button onClick={() => setDraft({ ...draft, exercises: [...draft.exercises, { id: crypto.randomUUID(), name: '', muscle: '', sets: 3, reps: 10, rest: 60, load: 0, notes: '' }] })}>+ Exercício</button><button className="primary" disabled={saving || !valid} onClick={() => onSave(draft)}>Salvar ficha</button><button onClick={onCancel}>Cancelar</button></div><p className="muted">Alterações valem para novas sessões. O histórico mantém a ficha original.</p></section>;
}

export function SimpleTrainingPage({ date, onDateChange }: { date: string; onDateChange: (date: string) => void }) {
  const { data, update, saving } = usePersonal();
  const [error, setError] = useState('');
  const [position, setPosition] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<Workout>();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const today = civilDate();
  const open = data.sessions.find(session => !session.endedAt);
  const active = open?.date === date ? open : undefined;
  const workouts = data.workouts.filter(workout => !workout.archived);
  const plan = data.trainingDays?.find(item => item.date === date);
  const suggestion = suggestedWorkout(workouts, data.sessions, date);
  const selected = plan?.kind === 'workout' ? workouts.find(workout => workout.id === plan.workoutId) : undefined;
  const save = async (change: (draft: PersonalData) => void) => { setError(''); try { await update(change); return true; } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o treino.'); return false; } };
  const setPlan = (value: string) => void save(draft => { draft.trainingDays = (draft.trainingDays ?? []).filter(item => item.date !== date); if (value === 'rest') draft.trainingDays.push({ date, kind: 'rest' }); else if (value) draft.trainingDays.push({ date, kind: 'workout', workoutId: value }); });
  const begin = (workout: Workout) => void save(draft => {
    if (date !== civilDate() || draft.sessions.some(session => !session.endedAt)) throw new Error('Comece em Hoje e finalize a sessão aberta primeiro.');
    const current = draft.workouts.find(item => item.id === workout.id && !item.archived);
    if (!current?.exercises.length) throw new Error('Adicione exercícios à ficha antes de começar.');
    const session = startSession(current);
    for (const exercise of current.exercises) {
      const previous = exerciseHistory(draft.sessions, exercise)[0];
      const history = previous ? historySets(previous, exercise) : [];
      session.sets.filter(set => set.exerciseId === exercise.id).forEach(set => { set.load = history.find(item => item.index === set.index)?.load ?? history.at(-1)?.load ?? set.load; if (isTimedExercise(exercise)) set.seconds = prescribedSeconds(exercise); });
    }
    draft.trainingDays = [...(draft.trainingDays ?? []).filter(item => item.date !== date), { date, kind: 'workout', workoutId: current.id }];
    draft.sessions.push(session);
  });
  const changeSession = (change: (session: Session) => void) => void save(draft => { const session = draft.sessions.find(item => item.id === active?.id); if (session && !session.endedAt) change(session); });
  const firstPending = active?.workout.exercises.findIndex(exercise => active.sets.some(set => set.exerciseId === exercise.id && !set.done)) ?? 0;
  useEffect(() => { if (active) setPosition(current => current[active.id] === undefined ? { ...current, [active.id]: Math.max(0, firstPending) } : current); }, [active?.id]);
  const index = active ? Math.min(position[active.id] ?? Math.max(0, firstPending), active.workout.exercises.length - 1) : 0;
  const exercise = active?.workout.exercises[index];
  const sets = active?.sets.filter(set => set.exerciseId === exercise?.id) ?? [];
  const history = exercise ? exerciseHistory(data.sessions, exercise, active?.id) : [];
  const remaining = active?.restUntil ? Math.max(0, Math.ceil((Date.parse(active.restUntil) - now) / 1000)) : 0;
  const done = active?.sets.filter(set => set.done).length ?? 0;
  const end = () => changeSession(session => { session.endedAt = new Date().toISOString(); delete session.restUntil; });
  return <div className="personal-page simple-training">
    {error && <p role="alert" className="personal-error">{error}</p>}
    {open && !active && <section className="panel"><p>Sessão aberta: {open.workout.name} · {open.date.split('-').reverse().join('/')}</p><button onClick={() => onDateChange(open.date)}>Retomar sessão</button></section>}
    {active && exercise ? <>
      <section className="panel simple-active-workout"><div className="personal-heading"><div><p className="telion-eyebrow">{active.workout.name}</p><h2>{exercise.name}</h2></div><span className="personal-badge">{index + 1}/{active.workout.exercises.length}</span></div><p className="simple-prescription">{exercise.sets} × {exercise.plannedReps || `${exercise.reps} reps`} · descanso {exercise.rest}s</p>
        {exercise.notes && <p className="muted">{exercise.notes}</p>}
        {history[0] && <p className="simple-last-load">Última vez · {historySets(history[0], exercise).map(set => `${set.load} kg`).join(' / ')}</p>}
        {remaining > 0 && <div className="simple-rest" role="timer"><strong>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong><span>Descanso · navegação livre</span><button disabled={saving} onClick={() => changeSession(session => { delete session.restUntil; })}>Pular</button></div>}
        <div className="simple-series-list">{sets.map(result => <SetRow key={`${active.id}-${exercise.id}-${result.index}`} result={result} timed={isTimedExercise(exercise)} saving={saving} onSave={value => changeSession(session => { recordTrainingSet(session, value, exercise.rest); })} />)}</div>
        <p className="muted">Repetições já preenchidas pela ficha; ajuste se necessário.</p><div className="simple-training-actions"><button disabled={index <= 0} aria-label="Exercício anterior" onClick={() => setPosition({ ...position, [active.id]: index - 1 })}><ArrowLeft size={18} /></button><span>{sets.filter(set => set.done).length}/{sets.length} séries feitas</span><button disabled={index >= active.workout.exercises.length - 1} aria-label="Próximo exercício" onClick={() => setPosition({ ...position, [active.id]: index + 1 })}><ArrowRight size={18} /></button></div>
        {history.length > 0 && <details><summary>Histórico de cargas</summary>{history.slice(0, 8).map(session => <p key={session.id}>{session.date.split('-').reverse().join('/')} · {historySets(session, exercise).map(set => `${set.load} kg × ${set.seconds !== undefined ? `${set.seconds}s` : set.reps}`).join(' · ')}</p>)}</details>}
      </section>
      <section className="panel"><div className="personal-heading"><h2>Checklist do treino</h2><span>{done}/{active.sets.length} séries</span></div><div className="simple-exercise-checklist">{active.workout.exercises.map((item, i) => { const results = active.sets.filter(set => set.exerciseId === item.id); const count = results.filter(set => set.done).length; return <button key={item.id} className={i === index ? 'is-selected' : ''} aria-current={i === index ? 'step' : undefined} onClick={() => setPosition({ ...position, [active.id]: i })}><span>{count === results.length && count > 0 ? '✓' : `${i + 1}.`} {item.name}</span><small>{count}/{results.length} · {count === results.length && count > 0 ? 'Feito' : 'Pendente'}</small></button>; })}</div>{isSessionComplete(active) ? <button className="primary" disabled={saving} onClick={end}>Finalizar treino</button> : <details><summary>Encerrar sessão</summary><p>As séries realizadas ficam salvas; as pendentes ficam registradas como não realizadas.</p><button disabled={saving} onClick={end}>Encerrar com séries pendentes</button></details>}</section>
    </> : active ? <section className="panel"><p>Esta sessão antiga não tem exercícios. Preserve os registros e encerre para começar outra.</p><button onClick={end} disabled={saving}>Encerrar sessão</button></section> : <>
      <section className="panel"><h2>Plano do dia</h2><label>Ficha ou descanso<select value={plan?.kind === 'rest' ? 'rest' : plan?.workoutId ?? ''} disabled={saving} onChange={event => setPlan(event.target.value)}><option value="">Sem plano definido</option><option value="rest">Sem treino · descanso</option>{workouts.map(workout => <option value={workout.id} key={workout.id}>{workout.name}</option>)}</select></label>{plan?.kind === 'rest' ? <p className="simple-rest-day">Dia sem treino. Descanse sem pendências.</p> : <>{!selected && suggestion && <p className="muted">Sugestão pela última ficha concluída: {suggestion.name} <button disabled={saving} onClick={() => setPlan(suggestion.id)}>Escolher</button></p>}{selected && <p>{selected.name} · {selected.exercises.length} exercícios</p>}</>}{(selected || (!plan && suggestion)) && date === today && <button className="primary" disabled={saving || !!open || !(selected ?? suggestion)!.exercises.length} onClick={() => begin((selected ?? suggestion)!)}>Começar</button>}{date !== today && <p className="muted">Você pode planejar este dia. Para começar, selecione Hoje.</p>}</section>
      {editing ? <WorkoutEditor key={editing.id} workout={editing} saving={saving} onCancel={() => setEditing(undefined)} onSave={workout => void save(draft => { const index = draft.workouts.findIndex(item => item.id === workout.id); if (index >= 0) draft.workouts[index] = workout; else draft.workouts.push(workout); }).then(ok => { if (ok) setEditing(undefined); })} /> : <section className="panel"><div className="personal-heading"><h2>Minhas fichas</h2><button onClick={() => setEditing({ id: crypto.randomUUID(), name: '', muscle: '', weekdays: [], exercises: [], notes: '' })}>+ Ficha</button></div><div className="simple-workout-list">{workouts.map(workout => <article key={workout.id}><div><h3>{workout.name}</h3><p>{workout.exercises.length} exercícios</p><details><summary>Ver ficha</summary><ol>{workout.exercises.map(item => <li key={item.id}>{item.name} · {item.sets} × {item.plannedReps || item.reps} · {item.rest}s</li>)}</ol></details></div><button onClick={() => setEditing(workout)}>Editar</button></article>)}</div><details><summary>Adicionar fichas de exemplo</summary><p>Quatro fichas editáveis, com séries, repetições e descanso. Ajuste ao seu treino antes de começar.</p><button disabled={saving} onClick={() => void save(installWorkoutExamples)}>Adicionar exemplos</button></details></section>}
    </>}
    <section className="panel"><h2>Registro do dia</h2>{data.sessions.filter(session => session.date === date && session.endedAt).map(session => <p key={session.id}>{isSessionComplete(session) ? '✓ Concluído' : 'Encerrado'} · {session.workout.name} · {session.sets.filter(set => set.done).length}/{session.sets.length} séries</p>)}{!data.sessions.some(session => session.date === date && session.endedAt) && <p className="muted">{plan?.kind === 'rest' ? 'Descanso planejado.' : 'Nenhuma sessão finalizada neste dia.'}</p>}</section>
  </div>;
}
