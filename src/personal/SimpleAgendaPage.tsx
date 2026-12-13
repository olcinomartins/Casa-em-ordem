import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays } from "lucide-react";
import { usePersonal } from "./PersonalProvider";
import { type AgendaTask } from "./taskDomain";
import { taskDoneOn, tasksForDate, toggleTaskDone, validTaskDate } from "./taskLogic";
import { careOccurrences, civilDate } from "./logic";
import { routineTitle } from "./routineExamples";
import { SimpleCarePage } from "./SimpleCarePage";
import "./simple-agenda.css";

export function SimpleAgendaPage({ date }: { date: string; onDateChange: (date: string) => void }) {
  const { data, update, saving } = usePersonal();
  const [repeat, setRepeat] = useState(false);
  const [newDate, setNewDate] = useState(date);
  const [newTime, setNewTime] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState("");
  const [scheduledDate, setScheduledDate] = useState(date);
  const [time, setTime] = useState("");
  useEffect(() => { setEditing(""); setNewDate(date); }, [date]);
  const tasks = (data.tasks ?? []).filter(task => !task.archived);
  const dayTasks = tasksForDate(tasks, date);
  const habits = careOccurrences(data.routines, date);
  const completed = dayTasks.filter(task => taskDoneOn(task,date)).length + habits.filter(item => data.entries.some(entry => entry.id === item.key && entry.status === "done")).length;
  const inbox = tasks.filter(task => !task.recurrence && !task.scheduledDate && task.status !== "done");
  const otherDays = tasks.filter(task => !task.recurrence && task.scheduledDate && task.scheduledDate !== date && task.status !== "done")
    .sort((a, b) => (a.scheduledDate ?? "").localeCompare(b.scheduledDate ?? ""));
  const run = async (action: () => Promise<void>) => {
    setError("");
    try { await action(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível salvar a tarefa."); }
  };
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const capturedTitle = title;
    const next: AgendaTask = { id: crypto.randomUUID(), title: capturedTitle.trim(), notes: "", workspace: "personal", project: "", assignee: "", status: "todo", priority: 2, scheduledDate: newDate || undefined, time: newTime || undefined, ...(repeat ? { recurrence: { kind: "interval", start: newDate || date, intervalDays: 1, weekdays: [] } } : {}) };
    void run(async () => {
      await update(draft => { (draft.tasks ??= []).push(next); });
      setTitle(current => current === capturedTitle ? "" : current);
    });
  };
  const schedule = async (taskId: string, target: string | undefined, nextTime?: string) => {
    if (target !== undefined && !validTaskDate(target)) throw new Error("Escolha uma data válida.");
    await update(draft => {
      const task = draft.tasks?.find(item => item.id === taskId);
      if (!task) throw new Error("Atividade não encontrada.");
      if (task.recurrence) { if (target) { if (task.recurrence.end && target > task.recurrence.end) throw new Error("A data precisa estar dentro do período da atividade."); task.recurrence.start = target; } }
      else task.scheduledDate = target;
      task.time = target && nextTime ? nextTime : undefined;
      // Keep advanced metadata unless the chosen time would make it invalid.
      if (!task.time || task.endTime && task.endTime <= task.time) task.endTime = undefined;
    });
    setEditing("");
  };
  const openSchedule = (task: AgendaTask) => {
    setEditing(task.id);
    setScheduledDate(task.recurrence?.start ?? task.scheduledDate ?? date);
    setTime(task.time ?? "");
  };
  const row = (task: AgendaTask, inDay: boolean) => {
    const done = taskDoneOn(task, date);
    return <article className={`simple-task${inDay && done ? " simple-task-done" : ""}`} key={task.id}>
      <div className="simple-task-main">
        <div><strong>{task.title}</strong><small>{task.time || "Sem horário"}{!inDay && task.scheduledDate ? ` · ${task.scheduledDate.split("-").reverse().join("/")}` : ""}{task.recurrence ? " · Recorrente" : ""}</small>{task.project && <small>{task.project}</small>}</div>
        <div className="simple-task-actions">
          {inDay ? <button disabled={saving} className={`compact-icon ${done ? "" : "primary"}`} title={done ? "Desfazer" : "Feito"} aria-label={`${done ? "Desfazer" : "Feito"}: ${task.title}`} onClick={() => void run(() => update(draft => { draft.tasks = toggleTaskDone(draft.tasks ?? [], task.id, date); }))}>{done ? "↶" : "✓"}</button>
            : <button disabled={saving} className="primary compact-icon" title="Trazer para este dia" aria-label={`Trazer para ${date}: ${task.title}`} onClick={() => void run(() => schedule(task.id, date, task.time))}>+</button>}
          {<button className="compact-icon" title="Agendar" aria-label={`Agendar: ${task.title}`} disabled={saving} aria-expanded={editing === task.id} onClick={() => editing === task.id ? setEditing("") : openSchedule(task)}><CalendarDays size={18} aria-hidden="true" /></button>}
        </div>
      </div>
      {editing === task.id && <form className="simple-task-schedule" onSubmit={event => { event.preventDefault(); void run(() => schedule(task.id, scheduledDate, time)); }}>
        <label>Dia<input type="date" required value={scheduledDate} onChange={event => setScheduledDate(event.target.value)} /></label>
        <label>Horário (opcional)<input type="time" value={time} onChange={event => setTime(event.target.value)} /></label>
        <button className="primary" disabled={saving}>Salvar</button>
        {!task.recurrence && task.scheduledDate && <button type="button" disabled={saving} onClick={() => void run(() => schedule(task.id, undefined))}>Voltar para a lista</button>}
        <button type="button" onClick={() => setEditing("")}>Cancelar</button>
      </form>}
    </article>;
  };
  const dayRows = [
    ...dayTasks.map(task => ({ key: task.id, time: task.time || "99", node: row(task, true) })),
    ...habits.map(item => {
      const entry = data.entries.find(value => value.id === item.key);
      const done = entry?.status === "done";
      return { key: item.key, time: item.time || "99", node: <article key={item.key} className={`simple-task${done ? " simple-task-done" : ""}`}><div className="simple-task-main"><div><strong>{routineTitle(item.plan.name)}</strong><small>{item.time ? `${item.time} · ` : ""}Hábito{entry?.status === "skipped" ? " · Não fiz" : ""}</small></div><button className={`compact-icon ${done ? "" : "primary"}`} disabled={saving || date > civilDate()} aria-label={`${done ? "Desfazer" : "Feito"}: ${item.plan.name}`} onClick={() => void run(() => update(draft => {
        const previous = draft.entries.find(value => value.id === item.key);
        draft.entries = draft.entries.filter(value => value.id !== item.key);
        if (!done) draft.entries.push({id:item.key,routineId:item.routineId,date,time:item.time,name:previous?.name ?? item.plan.name,status:"done",performedAt:date===civilDate()?new Date().toISOString():"",notes:previous?.notes ?? ""});
      }))}>{done ? "↶" : "✓"}</button></div></article> };
    }),
  ].sort((a,b) => a.time.localeCompare(b.time));
  return <div className="personal-page simple-agenda">
    {error && <p className="personal-error" role="alert">{error}</p>}
    <section className="panel">
      <div className="personal-heading"><h2>Meu dia</h2><span className="personal-badge">{completed}/{dayRows.length} feitos</span></div>
      <form className="simple-task-capture" onSubmit={add}><label htmlFor="simple-task-title"><span className="sr-only">Nova atividade</span><input id="simple-task-title" required maxLength={1000} value={title} onChange={event => setTitle(event.target.value)} placeholder="O que vou fazer?" /></label><button className="primary compact-icon" aria-label="Adicionar atividade" disabled={saving || !title.trim()}>+</button><details className="unified-capture-options"><summary>Data, horário ou repetir</summary><div className="simple-task-schedule"><label>Dia<input type="date" value={newDate} onChange={event=>setNewDate(event.target.value)}/></label><label>Horário<input type="time" value={newTime} onChange={event=>setNewTime(event.target.value)}/></label><label className="unified-repeat"><input type="checkbox" checked={repeat} onChange={event=>setRepeat(event.target.checked)}/>Todos os dias</label></div></details></form>
      {!dayRows.length && <p className="muted">Nada marcado para este dia. Adicione uma atividade acima.</p>}
      {dayRows.map(item => item.node)}
    </section>
    {inbox.length > 0 && <details className="panel"><summary>Sem data · {inbox.length}</summary>{inbox.map(task => row(task, false))}</details>}
    {otherDays.length > 0 && <details className="panel"><summary>Outros dias · {otherDays.length}</summary>{otherDays.map(task => row(task, false))}</details>}
    <details className="panel unified-habits"><summary>Ajustar hábitos</summary><SimpleCarePage date={date} onDateChange={()=>{}} managementOnly/></details>
  </div>;
}
