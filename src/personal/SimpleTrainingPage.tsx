import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ArrowUp, ArrowDown } from "lucide-react";
import type { Exercise, PersonalData, Session, SetResult, Workout } from "./domain";
import { civilDate, isTimedExercise, startSession } from "./logic";
import { usePersonal } from "./PersonalProvider";
import { TrainingHistory } from "./TrainingHistory";
import { applyPersonalWorkoutSplit, archiveLegacySplitE, hasPersonalWorkoutSplit, needsPersonalSplitRepair, personalWorkoutSplit } from "./personalWorkoutSplit";
import { isSessionComplete } from "./trainingProgress";
import { exerciseHistory, historySets, prescribedSeconds, recordTrainingSet, workoutGroups, completedWorkoutCounts, setCombinedWithPrevious, moveWorkoutGroup } from "./simpleTrainingLogic";
import { ExerciseLibrary } from "./ExerciseLibrary";
import { copyLibraryExercise, exerciseLibrary } from "./exerciseLibraryLogic";
import { configureField, fieldValue, isConfigured } from "./exerciseConfiguration";
import { sheetLetter } from "./workoutLabels";
import "./simple-training.css";

const sheetTitle = (workout: Workout) => workout.name.replace(/^(?:treino\s+)?[a-z]\s*[·:–—-]\s*/i, '');
const visibleNote = (notes: string) => /^valor de teste;?\s*ajuste conforme sua ficha\.?$/i.test(notes.trim()) ? '' : notes;

function SetRow({ result, timed, saving, onSave }: { result: SetResult; timed: boolean; saving: boolean; onSave: (result: SetResult) => void }) {
  const [load, setLoad] = useState(String(result.load));
  const [correcting, setCorrecting] = useState(false);
  const [amount, setAmount] = useState(String(timed ? result.seconds ?? 0 : result.reps));
  const valid = load !== "" && amount !== "" && Number.isFinite(+load) && +load >= 0 && Number.isFinite(+amount) && +amount >= 0;
  return <div className={`simple-set-inputs ${result.done ? "is-done" : ""}`}><span className="simple-set-number">{result.index + 1}<small>{result.done ? "Feita" : "Falta"}</small></span><label>Carga · kg<input aria-label={`Carga da série ${result.index + 1}`} type="number" inputMode="decimal" min="0" step="0.5" value={load} onChange={e => setLoad(e.target.value)} /></label><div className="simple-set-amount">{!correcting ? <button className="simple-correct-reps" title="Corrigir resultado real" onClick={() => setCorrecting(true)}>{amount}{timed ? "s" : " reps"}<small>Ajustar</small></button> : <label>{timed ? "Segundos" : "Reps"}<input aria-label={`${timed ? "Segundos" : "Repetições"} da série ${result.index + 1}`} type="number" inputMode="numeric" min="0" step="1" value={amount} onChange={e => setAmount(e.target.value)} /></label>}</div><button className={result.done ? "" : "primary"} disabled={saving || !valid} aria-label={`${result.done ? "Atualizar" : "Concluir"} série ${result.index + 1}`} title={result.done ? "Salvar correção" : "Concluir série"} onClick={() => onSave({ ...result, load: +load, reps: timed ? 0 : Math.floor(+amount), ...(timed ? { seconds: Math.floor(+amount) } : {}), done: true })}><Check size={18} /></button></div>;
}

function WorkoutEditor({ workout, library, saving, onSave, onCancel }: { workout: Workout; library: Exercise[]; saving: boolean; onSave: (workout: Workout) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(() => ({ ...structuredClone(workout), exercises: workout.exercises.map(exercise => ({ ...structuredClone(exercise), reps: isTimedExercise(exercise) ? prescribedSeconds(exercise) : exercise.reps })) }));
  const muscleGroups = [...new Set(["Peito", "Costas", "Ombros", "Bíceps", "Tríceps", "Pernas", "Glúteos", "Panturrilhas", "Abdômen", ...library.map(exercise=>exercise.muscle.trim()).filter(Boolean)])];
  const valid = draft.name.trim() && draft.exercises.length && draft.exercises.every(e => e.name.trim() && Number.isInteger(e.sets) && e.sets >= 1 && e.sets <= 100 && Number.isInteger(e.reps) && e.reps >= 0 && Number.isFinite(e.rest) && e.rest >= 0);
  return <section className="panel simple-workout-editor"><h2>Editar ficha</h2><datalist id="exercise-muscle-groups">{muscleGroups.map(group=><option key={group} value={group}/>)}</datalist><label>Nome da ficha<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>{draft.exercises.map((exercise, index) => <fieldset key={exercise.id}><legend>Exercício {index + 1}</legend><div className="simple-editor-order"><button type="button" aria-label={`Mover ${exercise.name || "exercício"} para cima`} title="Mover para cima" disabled={workoutGroups(draft)[0]?.exercises.some(item=>item.id===exercise.id)} onClick={()=>setDraft({...draft,exercises:moveWorkoutGroup(draft.exercises,index,-1)})}><ArrowUp size={16}/></button><button type="button" aria-label={`Mover ${exercise.name || "exercício"} para baixo`} title="Mover para baixo" disabled={workoutGroups(draft).at(-1)?.exercises.some(item=>item.id===exercise.id)} onClick={()=>setDraft({...draft,exercises:moveWorkoutGroup(draft.exercises,index,1)})}><ArrowDown size={16}/></button></div><label>Nome<input value={exercise.name} onChange={event => setDraft({ ...draft, exercises: draft.exercises.map((item, i) => i === index ? { ...item, name: event.target.value } : item) })} /></label><label>Grupo muscular<input list="exercise-muscle-groups" value={exercise.muscle} placeholder="Ex.: Peito" onChange={event => setDraft({ ...draft, exercises: draft.exercises.map((item, i) => i === index ? { ...item, muscle: event.target.value } : item) })} /></label><label>Medida<select aria-label={`Medida: ${exercise.name || "exercício"}`} value={isTimedExercise(exercise)?"time":"reps"} onChange={event=>setDraft({...draft,exercises:draft.exercises.map((item,i)=>i===index?{...item,plannedReps:event.target.value==="time"?`${item.reps} s`:undefined}:item)})}><option value="reps">Repetições</option><option value="time">Tempo · segundos</option></select></label><div className="simple-preset-fields">{([['sets', 'Séries'], ['reps', isTimedExercise(exercise) ? 'Segundos' : 'Reps'], ['load', 'Carga · kg'], ['rest', 'Descanso · s']] as const).map(([key, label]) => <label key={key}>{label}<input type="number" min={key === 'sets' ? 1 : 0} max={key === 'sets' ? 100 : undefined} step="1" value={fieldValue(exercise,key)} onChange={event => setDraft({ ...draft, exercises: draft.exercises.map((item, i) => i === index ? { ...configureField(item,key,event.target.value), ...(key === 'reps' && event.target.value !== '' ? { plannedReps: isTimedExercise(item) ? `${event.target.value} s` : undefined } : {}) } : item) })} /></label>)}</div>{index > 0 && <label className="simple-combine"><input type="checkbox" checked={!!exercise.combinationId && exercise.combinationId === draft.exercises[index - 1].combinationId} onChange={event => setDraft({ ...draft, exercises: setCombinedWithPrevious(draft.exercises, index, event.target.checked) })} />Combinar com anterior</label>}<button onClick={() => setDraft({ ...draft, exercises: draft.exercises.filter(item => item.id !== exercise.id) })}>Remover exercício</button></fieldset>)}<ExerciseLibrary exercises={library} usedIds={draft.exercises.map(exercise=>exercise.id)} onSelect={exercise=>setDraft(current=>current.exercises.some(item=>item.id===exercise.id)?current:{...current,exercises:[...current.exercises,{...copyLibraryExercise(exercise),reps:isTimedExercise(exercise)?prescribedSeconds(exercise):exercise.reps}]})}/><div className="simple-training-actions"><button onClick={() => setDraft({ ...draft, exercises: [...draft.exercises, { id: crypto.randomUUID(), name: '', muscle: '', sets: 1, reps: 0, rest: 0, load: 0, notes: '', unconfigured: ['sets','reps','load','rest'] }] })}>+ Exercício</button><button className="primary" disabled={saving || !valid} onClick={() => onSave(draft)}>Salvar ficha</button><button onClick={onCancel}>Cancelar</button></div><p className="muted">Alterações valem para novas sessões. O histórico mantém a ficha original.</p></section>;
}

export function SimpleTrainingPage({ date, onDateChange }: { date: string; onDateChange: (date: string) => void }) {
  const { data, update, saving } = usePersonal();
  const [error, setError] = useState('');
  const [splitApplied, setSplitApplied] = useState(false);
  const [editing, setEditing] = useState<Workout>();
  const [choice, setChoice] = useState<{ date: string; id: string }>();
  const [openedSession, setOpenedSession] = useState<{ id: string; date: string }>();
  const [expanded, setExpanded] = useState<string>();
  const repairAttempted = useRef(false);
  const needsRepair = needsPersonalSplitRepair(data);
  useEffect(() => {
    if (!needsRepair) { repairAttempted.current = false; return; }
    if (repairAttempted.current || saving) return;
    repairAttempted.current = true;
    void update(archiveLegacySplitE).catch(cause => setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar as fichas.'));
  }, [needsRepair, saving, update]);
  const [, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => { setExpanded(undefined); setChoice(current => current?.date === date ? current : undefined); setOpenedSession(current => current?.date === date ? current : undefined); }, [date]);
  const open = data.sessions.find(session => !session.endedAt);
  const active = open?.date === date && openedSession?.id === open.id && openedSession.date === date ? open : undefined;
  const library = exerciseLibrary(data.workouts, data.sessions);
  const workouts = data.workouts.filter(workout => !workout.archived);
  const selected = choice?.date === date ? workouts.find(workout => workout.id === choice.id) : undefined;
  const save = async (change: (draft: PersonalData) => void) => { setError(''); try { await update(change); return true; } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o treino.'); return false; } };
  const begin = (workout: Workout) => {
    let sessionId = '';
    void save(draft => {
      if (date !== civilDate() || draft.sessions.some(session => !session.endedAt)) throw new Error('Comece em Hoje e finalize a sessão aberta primeiro.');
      const current = draft.workouts.find(item => item.id === workout.id && !item.archived);
      if (!current?.exercises.length) throw new Error('Adicione exercícios à ficha antes de começar.');
      const session = startSession(current);
      sessionId = session.id;
      for (const exercise of current.exercises) {
        const previous = exerciseHistory(draft.sessions, exercise)[0];
        const history = previous ? historySets(previous, exercise) : [];
        session.sets.filter(set => set.exerciseId === exercise.id).forEach(set => { set.load = history.find(item => item.index === set.index)?.load ?? history.at(-1)?.load ?? set.load; if (isTimedExercise(exercise)) set.seconds = prescribedSeconds(exercise); });
      }
      draft.trainingDays = [...(draft.trainingDays ?? []).filter(item => item.date !== date), { date, kind: 'workout', workoutId: current.id }];
      draft.sessions.push(session);
    }).then(ok => { if (ok) { setOpenedSession({ id: sessionId, date }); setExpanded(undefined); } });
  };
  const changeSession = (change: (session: Session) => void) => void save(draft => { const session = draft.sessions.find(item => item.id === active?.id); if (session && !session.endedAt) change(session); });
  const remaining = active?.restUntil ? Math.max(0, Math.ceil((Date.parse(active.restUntil) - Date.now()) / 1000)) : 0;
  const lastLoad = (exercise: Workout['exercises'][number], exclude?: string) => { const previous = exerciseHistory(data.sessions, exercise, exclude)[0]; const loads = previous ? historySets(previous, exercise).map(set => set.load) : []; return loads.length ? `${Math.min(...loads)}${Math.min(...loads) === Math.max(...loads) ? '' : `–${Math.max(...loads)}`} kg` : `${exercise.load} kg · ficha`; };
  const end = () => changeSession(session => { session.endedAt = new Date().toISOString(); delete session.restUntil; });
  return <div className="personal-page simple-training">
    {error && <p role="alert" className="personal-error">{error}</p>}
    {!active && <>
      <section className="panel simple-picker-panel" aria-label="Fichas concluídas nos últimos 7 dias"><div className="simple-workout-choices">{completedWorkoutCounts(workouts, data.sessions, date).map(({ workout, count }, index) => <button key={workout.id} title={`${workout.name}: ${count} concluídos nos últimos 7 dias`} aria-label={`${workout.name}: ${count} concluídos nos últimos 7 dias`} className={selected?.id === workout.id ? 'is-selected' : ''} aria-pressed={selected?.id === workout.id} onClick={() => setChoice({ date, id: workout.id })}><strong>{sheetLetter(workout,index)}</strong><span>{count}</span></button>)}</div>{!workouts.length && <p className="muted">Crie uma ficha ou adicione os exemplos abaixo.</p>}</section>

      {open && <section className="panel"><p>Sessão aberta: {open.workout.name} · {open.date.split('-').reverse().join('/')}</p><button className="primary" onClick={() => { onDateChange(open.date); setOpenedSession({ id: open.id, date: open.date }); setExpanded(undefined); }}>Retomar</button></section>}
      {selected && !editing && <section id="simple-workout-preview" className="panel"><div className="personal-heading"><h2>{sheetTitle(selected)}</h2><button onClick={() => setEditing(selected)}>Editar</button></div><div className="simple-preview">{workoutGroups(selected).map(group => {
  const combined=group.exercises.length>1;
  const reps=group.exercises.map(item=>item.plannedReps||`${item.reps}`).join('/');
  const prescription=group.exercises.some(exercise=>!isConfigured(exercise)) ? "Configurar" : `${Math.max(...group.exercises.map(item=>item.sets))} × ${reps}${group.exercises.some(isTimedExercise)?'':' reps'} · ${Math.max(...group.exercises.map(item=>item.rest))}s`;
  const loads=group.exercises.map(exercise=>{
    if(!isConfigured(exercise)) return "—";
    const previous=exerciseHistory(data.sessions,exercise)[0];
    const values=previous?historySets(previous,exercise).map(set=>set.load):[];
    return values.length ? Math.min(...values)===Math.max(...values)?`${values[0]}`:`${Math.min(...values)}–${Math.max(...values)}` : '—';
  }).join(' + ');
  const title=group.exercises.map(item=>item.name).join(' + ');
  return <article className="simple-preview-row" key={group.id}><h3 title={title}>{title}</h3><div className="simple-preview-meta"><span title={combined?'Descanso após completar a rodada':'Séries, repetições e descanso'}>{prescription}</span><small title={group.exercises.map(item=>`${item.name}: ${lastLoad(item)}`).join(' · ')}>Última: {loads}{loads.includes('—')?'':' kg'}</small></div></article>;
})}</div><button className="primary" disabled={saving || !!open || date !== civilDate() || !selected.exercises.length || selected.exercises.some(exercise=>!isConfigured(exercise))} onClick={() => begin(selected)}>Começar</button>{selected.exercises.some(exercise=>!isConfigured(exercise)) && <p className="muted">Use Editar para preencher os campos pendentes. Nenhum valor foi sugerido para os exercícios novos.</p>}{date !== civilDate() && <p className="muted">Para começar, selecione Hoje.</p>}</section>}
      <TrainingHistory date={date}/>
      {!editing && <section className="panel simple-library-panel"><ExerciseLibrary exercises={library}/></section>}
      {editing && <WorkoutEditor key={editing.id} workout={editing} library={library} saving={saving} onCancel={() => setEditing(undefined)} onSave={workout => void save(draft => { const index = draft.workouts.findIndex(item => item.id === workout.id); if (index >= 0) draft.workouts[index] = workout; else draft.workouts.push(workout); }).then(ok => { if (ok) { setEditing(undefined); setChoice({ date, id: workout.id }); } })} />}
      <section className="panel simple-sheet-tools"><button onClick={() => setEditing({ id: crypto.randomUUID(), name: '', muscle: '', weekdays: [], exercises: [], notes: '' })}>+ Ficha</button><details><summary>Sua divisão A–D</summary><p className="muted">Organizada com os exercícios que você descreveu. Séries, repetições e descanso são editáveis; confirme as medidas com seu instrutor. Aplicar reorganiza as fichas A–D e arquiva a antiga ficha E, preservando o histórico.</p><ul className="simple-split-preview">{personalWorkoutSplit.map(workout=><li key={workout.id}><strong>{workout.name}</strong><small>{workoutGroups(workout).map(group=>group.exercises.map(exercise=>exercise.name).join(' + ')).join(' · ')}</small></li>)}</ul><button disabled={saving || !!open || hasPersonalWorkoutSplit(data)} className="primary" onClick={()=>void save(applyPersonalWorkoutSplit).then(ok=>{if(ok){setSplitApplied(true);setChoice(undefined);}})}>{hasPersonalWorkoutSplit(data)?'Divisão aplicada':'Aplicar divisão A–D'}</button>{open&&<p className="muted">Encerre a sessão aberta antes de reorganizar as fichas.</p>}{splitApplied&&<p role="status">Fichas prontas. Escolha uma letra acima.</p>}</details></section>
    </>}
    {active && <section className="panel"><div className="personal-heading"><h2>{sheetTitle(active.workout)}</h2><button onClick={() => setOpenedSession(undefined)} title="Ver fichas e histórico" aria-label="Ver fichas e histórico">Fichas</button></div><p className="muted">{active.sets.filter(set => set.done).length}/{active.sets.length} séries feitas</p>{remaining > 0 && <div className="simple-rest" role="timer"><strong>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong><span>Descanso</span><button disabled={saving} onClick={() => changeSession(session => { delete session.restUntil; })}>Pular</button></div>}<div className="simple-exercise-checklist">{workoutGroups(active.workout).map(group => { const ids = group.exercises.map(item => item.id); const results = active.sets.filter(set => ids.includes(set.exerciseId)); const count = results.filter(set => set.done).length; const isOpen = expanded === group.id; const combined = group.exercises.length > 1; return <article key={group.id} className="simple-accordion-item"><button className={`simple-accordion-toggle ${isOpen ? 'is-selected' : ''}`} aria-expanded={isOpen} aria-controls={`group-${group.id}`} onClick={() => setExpanded(isOpen ? undefined : group.id)}><span>{count === results.length && count > 0 && '✓ '}{group.exercises.map(item => item.name).join(' + ')}</span><small>{count}/{results.length}</small><ChevronDown size={18} /></button><div id={`group-${group.id}`} hidden={!isOpen} className="simple-accordion-content">{combined && <p className="simple-prescription">{Math.max(...group.exercises.map(item=>item.sets))} rodadas · descanso {Math.max(...group.exercises.map(item=>item.rest))}s após a rodada</p>}{group.exercises.map(exercise => <p className="simple-last-load simple-inline-last" key={exercise.id}>{combined && `${exercise.name} · `}Última carga · {lastLoad(exercise, active.id)}</p>)}{Array.from({ length: Math.max(...group.exercises.map(item => item.sets)) }, (_, round) => <div className="simple-round" key={round}>{combined && <p className="simple-round-title">Rodada {round + 1}</p>}{group.exercises.map(exercise => { const result = results.find(set => set.exerciseId === exercise.id && set.index === round); return result && <div key={exercise.id}>{combined && <p className="simple-component-name">{exercise.name}</p>}{round === 0 && <p className="simple-prescription">{exercise.plannedReps || `${exercise.reps} reps`}{!combined && <> · descanso {exercise.rest}s</>}</p>}{round === 0 && visibleNote(exercise.notes) && <details className="simple-exercise-note"><summary>Como registrar</summary><p>{visibleNote(exercise.notes)}</p></details>}<SetRow key={`${active.id}-${exercise.id}-${result.index}`} result={result} timed={isTimedExercise(exercise)} saving={saving} onSave={value => changeSession(session => { recordTrainingSet(session, value, exercise.rest); })} /></div>; })}</div>)}</div></article>; })}</div>{isSessionComplete(active) ? <button className="primary" disabled={saving} onClick={end}>Finalizar treino</button> : <details><summary>Encerrar sessão</summary><p>As séries realizadas ficam salvas; as pendentes ficam registradas como não realizadas.</p><button disabled={saving} onClick={end}>Encerrar com séries pendentes</button></details>}</section>}
  </div>;
}
