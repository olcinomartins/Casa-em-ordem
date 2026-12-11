import { useEffect, useState } from "react";
import { PersonalProvider, usePersonal } from "./PersonalProvider";
import { CarePage } from "./CarePage";
import { TrainingPage } from "./TrainingPage";
import { AgendaPage } from "./AgendaPage";
import { GepetoPanel } from "./GepetoPanel";
import { WeekStrip } from "../WeekStrip";
import { tasksForDate, taskDoneOn, toggleTaskDone } from "./taskLogic";
import { taskWorkspaces, type TaskWorkspace } from "./taskDomain";
import { careOccurrences, civilDate, startSession } from "./logic";
import { periods, type Workout } from "./domain";
export type PersonalPage = "day" | "care" | "training" | "agenda";
export function PersonalArea({ owner, page, navigate }: { owner: string; page: PersonalPage; navigate: (page: PersonalPage) => void }) {
  const [today, setToday] = useState(civilDate());
  const [date, setDate] = useState(civilDate());
  useEffect(() => {
    const refresh = () => setToday(previous => {
      const next = civilDate();
      if (next !== previous) setDate(selected => selected === previous ? next : selected);
      return next;
    });
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  return <PersonalProvider key={owner} owner={owner}>
    {page === "day" ? <MyDay today={today} date={date} onDateChange={setDate} navigate={navigate} />
      : page === "care" ? <CarePage date={date} onDateChange={setDate} />
      : page === "agenda" ? <><AgendaPage date={date} onDateChange={setDate} /><GepetoPanel /></>
      : <TrainingPage date={date} onDateChange={setDate} />}
  </PersonalProvider>;
}
function MyDay({ today, date, onDateChange, navigate }: { today: string; date: string; onDateChange: (date: string) => void; navigate: (page: PersonalPage) => void }) {
  const { data, update, saving } = usePersonal();
  const [error, setError] = useState("");
  const [workspace, setWorkspace] = useState<TaskWorkspace>("personal");
  const tasks = tasksForDate(data.tasks ?? [], date, workspace);
  const occurrences = careOccurrences(data.routines, date);
  const done = occurrences.filter(o => data.entries.some(e => e.id === o.key && e.status === "done")).length;
  const pending = occurrences.filter(o => !data.entries.some(e => e.id === o.key));
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const workouts = data.workouts.filter(w => !w.archived && w.weekdays.includes(weekday));
  const sessions = data.sessions.filter(s => s.date === date);
  const openSession = data.sessions.find(s => !s.endedAt);
  const primaryWorkout = workouts.find(w => !sessions.some(s => s.workoutId === w.id && s.endedAt)) ?? workouts[0];
  const taskDone = tasks.filter(t => taskDoneOn(t, date)).length;
  const beginWorkout = async (workout: Workout) => {
    if (date !== today || openSession) { navigate("training"); return; }
    setError("");
    try {
      await update(draft => {
        if (draft.sessions.some(s => !s.endedAt)) return;
        const current = draft.workouts.find(w => w.id === workout.id && !w.archived);
        if (!current) throw new Error("Esta ficha não está disponível. Abra Treinos para conferir.");
        draft.sessions.push(startSession(current));
      });
      navigate("training");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível iniciar o treino."); }
  };
  const dateLabel = new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Fortaleza" });
  return <div className="personal-page telion-my-day">
    <header className="telion-page-heading"><p className="telion-eyebrow">Seu ritmo, um dia de cada vez</p><h1>Meu Dia</h1><p className="muted">Escolha o dia e encontre o próximo passo.</p></header>
    <WeekStrip date={date} onChange={onDateChange} today={today} counts={day => tasksForDate(data.tasks ?? [], day, workspace).length + careOccurrences(data.routines, day).length} />
    <section className="panel telion-day-hero">
      <div><p className="telion-eyebrow">{date === today ? "Plano de hoje" : "Plano do dia"} · {dateLabel}</p><h2>{primaryWorkout ? primaryWorkout.name : "Abra espaço para o que importa."}</h2><p>{primaryWorkout ? `${primaryWorkout.muscle} · ${primaryWorkout.exercises.length} exercícios na sua ficha` : `${tasks.length - taskDone} tarefas e ${pending.length} atividades aguardam você.`}</p></div>
      {primaryWorkout ? <button className="primary" disabled={saving} onClick={() => void beginWorkout(primaryWorkout)}>{date !== today ? "Abrir ficha" : openSession ? "Retomar treino" : sessions.some(s => s.workoutId === primaryWorkout.id && s.endedAt) ? "Treinar novamente" : "Iniciar treino"}</button> : <button className="primary" onClick={() => navigate("agenda")}>Organizar o dia</button>}
    </section>
    {error && <p role="alert" className="personal-error">{error}</p>}
    <section className="panel telion-day-tasks">
      <div className="personal-heading"><div><p className="telion-eyebrow">Seu próximo passo</p><h2>Tarefas do dia</h2></div><button onClick={() => navigate("agenda")}>Abrir agenda</button></div>
      <label>Espaço<select value={workspace} onChange={event => setWorkspace(event.target.value as TaskWorkspace)}>{Object.entries(taskWorkspaces).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <p className="muted">{taskDone} de {tasks.length} concluídas · {(data.tasks ?? []).filter(t => t.workspace === workspace && !t.archived && !t.scheduledDate && !t.recurrence && t.status !== "done").length} sem data para organizar</p>
      {!tasks.length && <p className="muted">Nenhuma tarefa marcada para este dia neste espaço.</p>}
      {tasks.map(task => <div className="personal-day-item" key={task.id}><div><strong>{task.title}</strong><small>{task.time ?? "Sem horário"} · {task.project}{task.assignee ? ` · ${task.assignee}` : ""}</small></div><button disabled={saving} onClick={() => {
        setError("");
        void update(draft => { draft.tasks = toggleTaskDone(draft.tasks ?? [], task.id, date); }).catch(cause => setError(cause.message));
      }}>{taskDoneOn(task, date) ? "Reabrir" : "Concluir"}</button></div>)}
    </section>
    <div className="personal-grid">
      <section className="panel"><div className="personal-heading"><h2>Rotinas do dia</h2><button onClick={() => navigate("care")}>Ver rotinas</button></div>
        {!occurrences.length && <p className="muted">Nenhuma atividade programada para este dia.</p>}
        {Object.entries(periods).map(([period, label]) => {
          const items = occurrences.filter(o => o.plan.period === period);
          return items.length > 0 && <section key={period}><h3>{label}</h3>{items.map(o => {
            const entry = data.entries.find(e => e.id === o.key);
            return <div className="personal-day-item" key={o.key}><div><strong>{o.plan.name}</strong><small>{o.time || "Sem horário"} · {o.plan.category}</small><small>{o.plan.dose} {o.plan.instructions}</small></div>{entry ? <span className="personal-badge">{entry.status === "done" ? "Realizado" : "Não realizado"}</span> : <button disabled={saving} onClick={() => {
              if (date !== today) { navigate("care"); return; }
              setError("");
              void update(draft => { if (!draft.entries.some(e => e.id === o.key)) draft.entries.push({ id: o.key, routineId: o.routineId, date: o.date, time: o.time, name: o.plan.name, status: "done", performedAt: new Date().toISOString(), notes: "" }); }).catch(cause => setError(cause.message));
            }}>{date === today ? "Concluir" : "Ver registro"}</button>}</div>;
          })}</section>;
        })}
      </section>
      <section className="panel"><div className="personal-heading"><h2>Treinos do dia</h2><button onClick={() => navigate("training")}>Ver treinos</button></div>
        {!workouts.length && <p className="muted">Sem ficha programada para este dia. Explore suas fichas em Treinos.</p>}
        {workouts.map(workout => <article className="personal-exercise" key={workout.id}><h3>{workout.name}</h3><p>{workout.muscle} · {workout.exercises.length} exercícios</p><div className="personal-heading"><span className="personal-badge">{sessions.some(s => s.workoutId === workout.id && s.endedAt) ? "Realizado" : sessions.some(s => s.workoutId === workout.id) ? "Em andamento" : "Programado"}</span><button disabled={saving} onClick={() => void beginWorkout(workout)}>{date !== today ? "Abrir ficha" : openSession ? "Retomar" : "Iniciar"}</button></div></article>)}
        {openSession && !workouts.length && <button onClick={() => navigate("training")}>Retomar sessão em andamento</button>}
      </section>
    </div>
    <section className="panel telion-day-summary" aria-label="Resumo do dia"><div className="personal-stats"><div><strong>{taskDone}/{tasks.length}</strong><span>Tarefas concluídas</span></div><div><strong>{done}/{occurrences.length}</strong><span>Atividades realizadas</span></div><div><strong>{sessions.filter(s => s.endedAt).length}</strong><span>Treinos finalizados</span></div></div><progress max={occurrences.length || 1} value={done} aria-label="Conclusão das atividades do dia" /></section>
  </div>;
}
