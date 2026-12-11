import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Cardio, Exercise, PersonalData, Session, Workout } from "./domain";
import { addDays, civilDate, isTimedExercise, sessionVolume, startSession } from "./logic";
import { WeekStrip } from "../WeekStrip";
import { TelionPanel } from "./TelionPanel";
import { SportsPanel } from "./SportsPanel";
import { usePersonal } from "./PersonalProvider";

const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const uid = () => crypto.randomUUID();
const number = (value: string) => Math.max(0, Number(value) || 0);
const duration = (session: Session) => session.endedAt ? Math.max(0, Math.round((Date.parse(session.endedAt) - Date.parse(session.startedAt)) / 60000)) : 0;
const fmt = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const dateLabel = (value: string) => value.split("-").reverse().join("/");
const newExercise = (): Exercise => ({ id: uid(), name: "", muscle: "", sets: 3, reps: 10, load: 0, rest: 60, notes: "" });
const newWorkout = (): Workout => ({ id: uid(), name: "", muscle: "", weekdays: [], exercises: [newExercise()], notes: "" });
const newCardio = (date: string): Cardio => ({ id: uid(), date, activity: "", minutes: 30, notes: "" });

function SessionNumberInput({ value, integer = false, onSave }: { value: number; integer?: boolean; onSave: (value: number) => void }) {
  const [text, setText] = useState(String(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(String(value)); }, [value]);
  return <input type="number" min="0" step={integer ? "1" : "0.5"} inputMode={integer ? "numeric" : "decimal"} value={text}
    onFocus={() => { focused.current = true; }} onChange={event => { const text = event.target.value; setText(text); if (text !== "" && Number.isFinite(Number(text)) && Number(text) >= 0) onSave(integer ? Math.floor(Number(text)) : Number(text)); }}
    onBlur={() => { focused.current = false; const parsed = number(text); const next = integer ? Math.floor(parsed) : parsed; setText(String(next)); if (next !== value) onSave(next); }} />;
}

function SessionNotesInput({ value, onSave }: { value: string; onSave: (value: string) => void }) {
  const [text, setText] = useState(value);
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(value); }, [value]);
  return <textarea value={text} onFocus={() => { focused.current = true; }} onChange={event => { setText(event.target.value); onSave(event.target.value); }}
    onBlur={() => { focused.current = false; if (text !== value) onSave(text); }} />;
}

export function TrainingPage({ date: suppliedDate, onDateChange }: { date?: string; onDateChange?: (date: string) => void }) {
  const [ownDate, setOwnDate] = useState(civilDate());
  const date = suppliedDate ?? ownDate;
  const today = civilDate();
  const changeDate = (value: string) => { setOwnDate(value); onDateChange?.(value); };
  const { data, update, saving } = usePersonal();
  const [tab, setTab] = useState<"today" | "workouts" | "history" | "cardio" | "progress" | "sports">("today");
  const [editor, setEditor] = useState<Workout | null>(null);
  const [cardio, setCardio] = useState<Cardio>(() => newCardio(date));
  useEffect(() => {
    setCardio(current => data.cardio.some(item => item.id === current.id) ? current : { ...current, date });
  }, [date]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState("");
  const [now, setNow] = useState(Date.now());
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const save = async (change: (draft: PersonalData) => void, success = "") => {
    setError("");
    try { await update(change); if (success) setMessage(success); return true; }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível salvar. Tente novamente."); return false; }
  };
  const sessions = [...data.sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const openSessions = sessions.filter(item => !item.endedAt);
  const activeSession = openSessions.find(item => item.id === selectedSession) ?? openSessions[0];
  const weekday = new Date(`${date}T12:00:00-03:00`).getUTCDay();
  const weekStart = addDays(date, -((weekday + 6) % 7));
  const weekEnd = addDays(weekStart, 7);
  const week = sessions.filter(item => item.endedAt && item.date >= weekStart && item.date < weekEnd);
  const catalog = [...new Map([...data.sessions.flatMap(item => item.workout.exercises), ...data.workouts.flatMap(item => item.exercises)].map(item => [item.id, item])).values()];
  const exerciseId = selectedExercise || catalog[0]?.id || "";
  const progress = sessions.filter(item => item.endedAt && item.sets.some(set => set.exerciseId === exerciseId && set.done && set.reps > 0)).reverse().map(item => {
    const sets = item.sets.filter(set => set.exerciseId === exerciseId && set.done && set.reps > 0);
    return { date: item.date, volume: sets.reduce((total, set) => total + set.reps * set.load, 0), load: Math.max(...sets.map(set => set.load)), reps: sets.reduce((total, set) => total + set.reps, 0) };
  });
  function editExercise(index: number, change: Partial<Exercise>) {
    setEditor(current => current && ({ ...current, exercises: current.exercises.map((item, i) => i === index ? { ...item, ...change } : item) }));
  }
  async function submitWorkout(event: FormEvent) {
    event.preventDefault();
    if (!editor) return;
    if (!editor.name.trim() || !editor.exercises.length || editor.exercises.some(item => !item.name.trim() || item.sets < 1 || (item.reps < 1 && !item.plannedReps?.trim()))) { setError("Informe o nome da ficha e ao menos um exercício com séries e repetições válidas."); return; }
    const copy = structuredClone(editor);
    if (await save(draft => { const index = draft.workouts.findIndex(item => item.id === copy.id); if (index < 0) draft.workouts.push(copy); else draft.workouts[index] = copy; }, "Ficha salva.")) setEditor(null);
  }
  function changeSession(id: string, change: (session: Session) => void) {
    void save(draft => { const session = draft.sessions.find(item => item.id === id); if (session && !session.endedAt) change(session); });
  }
  useEffect(() => { if (editor) requestAnimationFrame(() => { document.getElementById("training-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }); document.querySelector<HTMLInputElement>("#training-editor input")?.focus({ preventScroll: true }); }); }, [editor?.id]);
  async function begin(workout: Workout) {
    if (date !== today) { setMessage("Selecione hoje para iniciar uma sessão. A biblioteca continua disponível para planejar."); setTab("workouts"); return; }
    if (openSessions.length) { setTab("today"); setSelectedSession(openSessions[0].id); setMessage("Retome ou finalize a sessão aberta antes de iniciar outra."); return; }
    const session = startSession(workout);
    if (await save(draft => { draft.sessions.push(session); }, "Sessão iniciada. Cada alteração é salva automaticamente.")) { setSelectedSession(session.id); setTab("today"); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }
  async function submitCardio(event: FormEvent) {
    event.preventDefault();
    if (!cardio.activity.trim() || !cardio.date || cardio.minutes <= 0) { setError("Informe modalidade, data e duração maior que zero."); return; }
    const copy = { ...cardio };
    if (await save(draft => { const index = draft.cardio.findIndex(item => item.id === copy.id); if (index < 0) draft.cardio.push(copy); else draft.cardio[index] = copy; }, "Cardio salvo.")) setCardio(newCardio(date));
  }
  return <div className="personal-page personal-training">
    <header className="personal-heading telion-page-intro"><div><span className="telion-eyebrow">Movimento · constância</span><h2>Seu próximo movimento.</h2><p className="muted">Um treino de cada vez. O plano e a execução no mesmo lugar.</p></div><span aria-live="polite" className="muted">{saving ? "Salvando…" : ""}</span></header>
    {error && <p role="alert" className="personal-error">{error}</p>}
    {message && <p role="status">{message}</p>}
    <WeekStrip date={date} onChange={changeDate} today={today} title="Sua semana de treino" counts={day => data.workouts.filter(item => !item.archived && item.weekdays.includes(new Date(`${day}T12:00:00-03:00`).getUTCDay())).length} />
    <nav className="personal-tabs telion-tabs actions" aria-label="Áreas dos treinos">{([['today', 'Meu dia'], ['workouts', 'Biblioteca de fichas'], ['history', 'Histórico'], ['progress', 'Evolução'], ['cardio', 'Cardio'], ['sports', 'Tênis e mobilidade']] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}</nav>
    {activeSession && tab !== "today" && <section className="panel telion-hero"><span className="telion-eyebrow">Sessão em andamento</span><h3>{activeSession.workout.name}</h3><p className="muted">{dateLabel(activeSession.date)} · seu progresso está salvo.</p><button type="button" onClick={() => { setTab("today"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Retomar sessão</button></section>}
    {tab === "today" && !activeSession && <section className="telion-hero panel"><span className="telion-eyebrow">{date === today ? "Hoje" : dateLabel(date)} · treino do dia</span><h3>{data.workouts.find(item => !item.archived && item.weekdays.includes(weekday))?.name ?? "Espaço para se movimentar."}</h3><p className="muted">{date === today ? "Escolha sua ficha e registre cada série no seu ritmo." : "Consulte o planejamento deste dia. As sessões são iniciadas na data de hoje."}</p><div className="actions">{data.workouts.filter(item => !item.archived && item.weekdays.includes(weekday)).map(workout => <button type="button" key={workout.id} disabled={saving} onClick={() => date === today ? void begin(workout) : setTab("workouts")}>{date === today ? `Iniciar ${workout.name}` : `Ver ${workout.name} na biblioteca`}</button>)}<button type="button" onClick={() => setTab("workouts")}>Abrir biblioteca</button></div></section>}
    {activeSession && tab === "today" && <section className="panel personal-session" aria-label="Sessão em andamento">
      <div className="personal-heading"><div><h3>Em andamento · {activeSession.workout.name}</h3><p className="muted">{dateLabel(activeSession.date)} · {activeSession.sets.filter(set => set.done && (set.reps > 0 || (set.seconds ?? 0) > 0)).length}/{activeSession.sets.length} séries realizadas · {Math.max(0, Math.floor((now - Date.parse(activeSession.startedAt)) / 60000))} min</p></div><strong>{fmt(sessionVolume(activeSession))} kg·rep</strong></div>
      {openSessions.length > 1 && <label>Sessão aberta<select value={activeSession.id} onChange={event => setSelectedSession(event.target.value)}>{openSessions.map(item => <option key={item.id} value={item.id}>{item.workout.name} · {dateLabel(item.date)}</option>)}</select></label>}
      {activeSession.restUntil && <div className="personal-rest" role="status"><strong>{Date.parse(activeSession.restUntil) > now ? `Descanso: ${Math.ceil((Date.parse(activeSession.restUntil) - now) / 1000)} s` : "Descanso concluído"}</strong><button type="button" onClick={() => changeSession(activeSession.id, item => { delete item.restUntil; })}>Encerrar descanso</button><small className="muted">O horário de término fica salvo. Não há alarme com o aplicativo fechado.</small></div>}
      {activeSession.workout.exercises.map(exercise => {
        const timed = isTimedExercise(exercise);
        const previous = sessions.find(item => item.id !== activeSession.id && !!item.endedAt && item.startedAt < activeSession.startedAt && item.sets.some(set => set.exerciseId === exercise.id && set.done));
        return <article className="personal-exercise" key={exercise.id}>
          <h4>{exercise.name}</h4><p className="muted">{exercise.muscle} · Planejado: {exercise.sets} × {exercise.plannedReps || exercise.reps} · {!timed && <>{fmt(exercise.load)} kg · </>}descanso {exercise.rest} s</p>
          {(exercise.equipment || exercise.notes) && <details><summary>Equipamento e instruções</summary>{exercise.equipment && <p className="muted">{exercise.equipment}</p>}{exercise.notes && <p>{exercise.notes}</p>}</details>}
          <p className="muted">{previous ? `Anterior (${dateLabel(previous.date)}): ${previous.sets.filter(set => set.exerciseId === exercise.id && set.done).map(set => set.seconds !== undefined ? `${set.seconds} s` : `${set.reps} × ${fmt(set.load)} kg`).join("; ")}` : "Ainda sem execução anterior deste exercício."}</p>
          {activeSession.sets.filter(set => set.exerciseId === exercise.id).map(set => <div className="personal-set-row" key={set.index}>
            <span>Série {set.index + 1}</span>
            <label>{timed ? "Tempo (segundos)" : "Repetições"}<SessionNumberInput key={`${activeSession.id}-${timed ? "seconds" : "reps"}`} integer value={timed ? set.seconds ?? 0 : set.reps} onSave={value => { changeSession(activeSession.id, item => { const target = item.sets.find(result => result.exerciseId === exercise.id && result.index === set.index); if (target) { if (timed) target.seconds = value; else target.reps = value; } }); }} /></label>
            {!timed && <label>Carga (kg)<SessionNumberInput key={`${activeSession.id}-load`} value={set.load} onSave={value => { changeSession(activeSession.id, item => { const target = item.sets.find(result => result.exerciseId === exercise.id && result.index === set.index); if (target) target.load = value; }); }} /></label>}
            <label className="personal-check"><input type="checkbox" checked={set.done} onChange={event => { const done = event.target.checked; changeSession(activeSession.id, item => { const target = item.sets.find(result => result.exerciseId === exercise.id && result.index === set.index); if (target) target.done = done; if (done && exercise.rest > 0) item.restUntil = new Date(Date.now() + exercise.rest * 1000).toISOString(); }); }} />Feita</label>
          </div>)}
          <button type="button" onClick={() => changeSession(activeSession.id, item => { item.restUntil = new Date(Date.now() + exercise.rest * 1000).toISOString(); })}>Iniciar descanso · {exercise.rest} s</button>
        </article>;
      })}
      <label>Notas da sessão<SessionNotesInput key={activeSession.id} value={activeSession.notes} onSave={notes => { changeSession(activeSession.id, item => { item.notes = notes; }); }} /></label>
      <p className="muted">Alterações e séries são salvas automaticamente neste aparelho; o envio ao OneDrive acontece em segundo plano.</p>
      <details><summary>Como os registros entram no histórico</summary><p className="muted">Você pode sair e retomar esta sessão. Ao finalizar, séries feitas com repetições reais informadas entram no volume. Alvos permanecem textuais; registre segundos reais nos exercícios por tempo e repetições reais nos demais. Tempos não entram no volume em kg·rep.</p></details>
      <button type="button" disabled={saving} onClick={() => { void save(draft => { const session = draft.sessions.find(item => item.id === activeSession.id); if (session && !session.endedAt) { session.endedAt = new Date().toISOString(); delete session.restUntil; } }, "Sessão finalizada. Séries não feitas foram preservadas como pendentes no histórico."); }}>Finalizar{activeSession.sets.some(set => !set.done) ? " sessão parcial" : " sessão"}</button>
    </section>}
    {tab === "today" && <div className="telion-section-heading"><h3>O ritmo da semana</h3><p className="muted">Seu progresso vem da continuidade.</p></div>}
    {tab === "today" && <>
    <div className="personal-stats personal-grid">
      <article className="panel"><span>Sessões na semana</span><strong>{week.length}</strong><small>{dateLabel(weekStart)} a {dateLabel(addDays(weekEnd, -1))}</small></article>
      <article className="panel"><span>Volume realizado</span><strong>{fmt(week.reduce((sum, item) => sum + sessionVolume(item), 0))} kg·rep</strong><small>Séries concluídas na semana</small></article>
      <article className="panel"><span>Tempo de treino</span><strong>{week.reduce((sum, item) => sum + duration(item), 0)} min</strong><small>Sessões finalizadas na semana</small></article>
    </div>
    </>}
    {tab === "sports" && <SportsPanel date={date} />}
    {tab === "workouts" && <>
      <TelionPanel onPreview={workout => setEditor(workout)} />
      <div className="actions"><button type="button" onClick={() => setEditor(newWorkout())}>Nova ficha</button><label className="personal-check"><input type="checkbox" checked={showArchived} onChange={event => setShowArchived(event.target.checked)} />Mostrar arquivadas</label></div>
      {editor && <form id="training-editor" className="panel personal-form" onSubmit={submitWorkout}>
        <h3>{data.workouts.some(item => item.id === editor.id) ? "Editar ficha" : "Nova ficha"}</h3>
        <div className="personal-grid"><label>Nome da ficha<input required value={editor.name} onChange={event => setEditor({ ...editor, name: event.target.value })} /></label><label>Grupo muscular<input value={editor.muscle} onChange={event => setEditor({ ...editor, muscle: event.target.value })} /></label></div>
        <fieldset><legend>Dias planejados</legend><div className="actions">{days.map((day, index) => <label key={day} className="personal-check"><input type="checkbox" checked={editor.weekdays.includes(index)} onChange={event => setEditor({ ...editor, weekdays: event.target.checked ? [...editor.weekdays, index] : editor.weekdays.filter(value => value !== index) })} />{day}</label>)}</div></fieldset>
        <label>Observações da ficha<textarea value={editor.notes} onChange={event => setEditor({ ...editor, notes: event.target.value })} /></label>
        {editor.exercises.map((exercise, index) => <fieldset key={exercise.id} className="personal-exercise"><legend>Exercício {index + 1}</legend>
          <div className="personal-grid"><label>Nome<input required value={exercise.name} onChange={event => editExercise(index, { name: event.target.value })} /></label><label>Grupo muscular<input value={exercise.muscle} onChange={event => editExercise(index, { muscle: event.target.value })} /></label>
            <label>Séries<input type="number" required min="1" max="100" step="1" value={exercise.sets} onChange={event => editExercise(index, { sets: Math.floor(number(event.target.value)) })} /></label><label>Repetições<input type="number" required min={exercise.plannedReps?.trim() ? "0" : "1"} step="1" value={exercise.reps} onChange={event => editExercise(index, { reps: Math.floor(number(event.target.value)) })} /></label>
            <label>Alvo textual (opcional)<input value={exercise.plannedReps ?? ""} placeholder="8–10/lado ou 20–30 s" onChange={event => editExercise(index, { plannedReps: event.target.value })} /></label><label>Equipamento<input value={exercise.equipment ?? ""} onChange={event => editExercise(index, { equipment: event.target.value })} /></label><label>Carga (kg)<input type="number" min="0" step="0.5" value={exercise.load} onChange={event => editExercise(index, { load: number(event.target.value) })} /></label><label>Descanso (segundos)<input type="number" min="0" step="1" value={exercise.rest} onChange={event => editExercise(index, { rest: Math.floor(number(event.target.value)) })} /></label></div>
          <label>Observações<textarea value={exercise.notes} onChange={event => editExercise(index, { notes: event.target.value })} /></label>
          <button type="button" onClick={() => setEditor({ ...editor, exercises: editor.exercises.filter((_, i) => i !== index) })}>Retirar da ficha</button>
        </fieldset>)}
        <div className="actions"><button type="button" onClick={() => setEditor({ ...editor, exercises: [...editor.exercises, newExercise()] })}>Adicionar exercício</button>
          <label>Reutilizar exercício<select value="" onChange={event => { const exercise = catalog.find(item => item.id === event.target.value); if (exercise && !editor.exercises.some(item => item.id === exercise.id)) setEditor({ ...editor, exercises: [...editor.exercises, { ...exercise }] }); }}><option value="">Selecione do catálogo</option>{catalog.filter(exercise => !editor.exercises.some(item => item.id === exercise.id)).map(exercise => <option key={exercise.id} value={exercise.id}>{exercise.name} · {exercise.muscle}</option>)}</select></label></div>
        <p className="muted">Editar mantém a identidade dos exercícios para acompanhar evolução. Retirar da ficha preserva sessões anteriores. Reutilizar mantém a mesma identidade em outras fichas.</p>
        <div className="actions"><button disabled={saving} type="submit">Salvar ficha</button><button type="button" onClick={() => setEditor(null)}>Cancelar</button></div>
      </form>}
      <div className="personal-grid telion-card-grid">{data.workouts.filter(item => showArchived || !item.archived).map(workout => <article className="panel" key={workout.id}><h3>{workout.name}{workout.archived ? " · Arquivada" : ""}</h3><p>{workout.muscle}</p><p className="muted">{workout.weekdays.length ? workout.weekdays.map(day => days[day]).join(" · ") : "Sem dias fixos"}{workout.weekdays.includes(weekday) && !workout.archived ? " · Planejado neste dia" : ""}</p><details><summary>{workout.exercises.length} exercícios · ver ficha</summary><ul>{workout.exercises.map(exercise => <li key={exercise.id}>{exercise.name} · {exercise.sets} × {exercise.plannedReps || exercise.reps}{!isTimedExercise(exercise) && <> · {fmt(exercise.load)} kg</>}</li>)}</ul></details>{workout.notes && <p>{workout.notes}</p>}<div className="actions">{!workout.archived && <button type="button" disabled={saving} onClick={() => void begin(workout)}>{date !== today ? "Planejado · inicie no dia de hoje" : openSessions.length ? "Retomar sessão aberta" : "Iniciar treino"}</button>}<button type="button" onClick={() => setEditor(structuredClone(workout))}>Editar</button><button type="button" disabled={saving} onClick={() => void save(draft => { const target = draft.workouts.find(item => item.id === workout.id); if (target) target.archived = !target.archived; }, workout.archived ? "Ficha restaurada." : "Ficha arquivada. Histórico preservado.")}>{workout.archived ? "Restaurar" : "Arquivar"}</button></div></article>)}</div>
      {!data.workouts.length && <p className="panel muted">Crie sua primeira ficha com os exercícios e as cargas planejadas.</p>}
    </>}
    {tab === "history" && <section className="panel"><h3>Histórico de sessões</h3>{!sessions.length && <p className="muted">As sessões aparecerão aqui após iniciar um treino.</p>}{sessions.map(session => <details key={session.id}><summary>{dateLabel(session.date)} · {session.workout.name} · {session.endedAt ? `${duration(session)} min` : "Em andamento"} · {session.sets.filter(set => set.done && (set.reps > 0 || (set.seconds ?? 0) > 0)).length}/{session.sets.length} séries · {fmt(sessionVolume(session))} kg·rep</summary><p className="muted">Início: {new Date(session.startedAt).toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}{session.endedAt ? ` · Fim: ${new Date(session.endedAt).toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}` : ""}</p>{session.workout.exercises.map(exercise => <div key={exercise.id}><h4>{exercise.name}</h4><p className="muted">Planejado: {exercise.sets} × {exercise.plannedReps || exercise.reps}{!isTimedExercise(exercise) && <> · {fmt(exercise.load)} kg</>}</p><ul>{session.sets.filter(set => set.exerciseId === exercise.id).map(set => <li key={set.index}>Série {set.index + 1}: {set.seconds !== undefined ? `${set.seconds} s` : `${set.reps} × ${fmt(set.load)} kg`} · {set.done ? "Feita" : "Não realizada"}</li>)}</ul></div>)}{session.notes && <p>Notas: {session.notes}</p>}{!session.endedAt && <button type="button" onClick={() => { setTab("today"); setSelectedSession(session.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Retomar</button>}</details>)}</section>}
    {tab === "progress" && <section className="panel"><h3>Evolução por exercício</h3><label>Exercício<select value={exerciseId} onChange={event => setSelectedExercise(event.target.value)}><option value="">Selecione</option>{catalog.map(exercise => <option key={exercise.id} value={exercise.id}>{exercise.name} · {exercise.muscle}</option>)}</select></label><p className="muted">Comparação pelo identificador do exercício, em sessões finalizadas. Volume = carga × repetições das séries feitas.</p>{progress.length ? <><svg viewBox="0 0 600 180" role="img" aria-label="Volume por sessão, da mais antiga à mais recente" style={{ width: "100%", maxHeight: 220 }}><line x1="20" y1="155" x2="580" y2="155" stroke="currentColor" opacity="0.25" /><polyline fill="none" stroke="currentColor" strokeWidth="3" points={progress.map((point, index) => `${20 + (index / Math.max(1, progress.length - 1)) * 560},${155 - point.volume / Math.max(1, ...progress.map(item => item.volume)) * 130}`).join(" ")} />{progress.map((point, index) => <circle key={`${point.date}-${index}`} cx={20 + (index / Math.max(1, progress.length - 1)) * 560} cy={155 - point.volume / Math.max(1, ...progress.map(item => item.volume)) * 130} r="4" fill="currentColor"><title>{dateLabel(point.date)}: {fmt(point.volume)} kg·rep</title></circle>)}</svg><div className="personal-table-wrap"><table><thead><tr><th>Data</th><th>Maior carga (kg)</th><th>Repetições</th><th>Volume (kg·rep)</th></tr></thead><tbody>{progress.map((point, index) => <tr key={index}><td>{dateLabel(point.date)}</td><td>{fmt(point.load)}</td><td>{point.reps}</td><td>{fmt(point.volume)}</td></tr>)}</tbody></table></div></> : <p className="muted">Conclua séries deste exercício e finalize a sessão para acompanhar sua evolução.</p>}</section>}
    {tab === "cardio" && <><form className="panel personal-form" onSubmit={submitCardio}><h3>{data.cardio.some(item => item.id === cardio.id) ? "Editar cardio" : "Registrar cardio"}</h3><div className="personal-grid"><label>Modalidade<input required placeholder="Caminhada, corrida, bicicleta…" value={cardio.activity} onChange={event => setCardio({ ...cardio, activity: event.target.value })} /></label><label>Data<input type="date" required value={cardio.date} onChange={event => setCardio({ ...cardio, date: event.target.value })} /></label><label>Duração (minutos)<input type="number" required min="0.1" step="0.1" value={cardio.minutes} onChange={event => setCardio({ ...cardio, minutes: number(event.target.value) })} /></label><label>Distância (km, opcional)<input type="number" min="0" step="0.01" value={cardio.distance ?? ""} onChange={event => setCardio({ ...cardio, distance: event.target.value === "" ? undefined : number(event.target.value) })} /></label></div><label>Observações<textarea value={cardio.notes} onChange={event => setCardio({ ...cardio, notes: event.target.value })} /></label>{cardio.distance && cardio.minutes > 0 ? <p>Ritmo médio: {pace(cardio.minutes, cardio.distance)} min/km</p> : null}<div className="actions"><button type="submit" disabled={saving}>Salvar cardio</button><button type="button" onClick={() => setCardio(newCardio(date))}>Limpar</button></div></form><section className="panel"><h3>Histórico de cardio</h3><p className="muted">Na semana: {fmt(data.cardio.filter(item => item.date >= weekStart && item.date < weekEnd).reduce((sum, item) => sum + item.minutes, 0))} minutos</p>{!data.cardio.length && <p className="muted">Nenhuma atividade registrada.</p>}{[...data.cardio].sort((a, b) => b.date.localeCompare(a.date)).map(item => <article key={item.id} className="personal-exercise"><h4>{item.activity} · {dateLabel(item.date)}</h4><p>{fmt(item.minutes)} min{item.distance ? ` · ${fmt(item.distance)} km · ${pace(item.minutes, item.distance)} min/km` : ""}</p>{item.notes && <p>{item.notes}</p>}<button type="button" onClick={() => setCardio({ ...item })}>Editar registro</button></article>)}</section></>}
  </div>;
}

function pace(minutes: number, distance: number) {
  const seconds = Math.round(minutes / distance * 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
