import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays } from "lucide-react";
import { usePersonal } from "./PersonalProvider";
import { SimpleDatePicker } from "./SimpleDatePicker";
import { taskWorkspaces, type AgendaTask, type TaskWorkspace } from "./taskDomain";
import { taskDoneOn, tasksForDate, toggleTaskDone, validTaskDate } from "./taskLogic";
import { civilDate } from "./logic";
import "./simple-agenda.css";

export function SimpleAgendaPage({ date, onDateChange }: { date: string; onDateChange: (date: string) => void }) {
  const { data, update, saving } = usePersonal();
  const [workspace, setWorkspace] = useState<TaskWorkspace>("personal");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState("");
  const [scheduledDate, setScheduledDate] = useState(date);
  const [time, setTime] = useState("");
  useEffect(() => { setEditing(""); }, [date, workspace]);
  const tasks = (data.tasks ?? []).filter(task => !task.archived && task.workspace === workspace);
  const dayTasks = tasksForDate(tasks, date);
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
    const next: AgendaTask = { id: crypto.randomUUID(), title: capturedTitle.trim(), notes: "", workspace, project: "", assignee: "", status: "todo", priority: 2 };
    void run(async () => {
      await update(draft => { (draft.tasks ??= []).push(next); });
      setTitle(current => current === capturedTitle ? "" : current);
    });
  };
  const schedule = async (taskId: string, target: string | undefined, nextTime?: string) => {
    if (target !== undefined && !validTaskDate(target)) throw new Error("Escolha uma data válida.");
    await update(draft => {
      const task = draft.tasks?.find(item => item.id === taskId);
      if (!task || task.recurrence) throw new Error("Edite a programação recorrente nas opções avançadas.");
      task.scheduledDate = target;
      task.time = target && nextTime ? nextTime : undefined;
      // Keep advanced metadata unless the chosen time would make it invalid.
      if (!task.time || task.endTime && task.endTime <= task.time) task.endTime = undefined;
    });
    setEditing("");
  };
  const openSchedule = (task: AgendaTask) => {
    setEditing(task.id);
    setScheduledDate(task.scheduledDate ?? date);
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
          {!task.recurrence && <button className="compact-icon" title="Agendar" aria-label={`Agendar: ${task.title}`} disabled={saving} aria-expanded={editing === task.id} onClick={() => editing === task.id ? setEditing("") : openSchedule(task)}><CalendarDays size={18} aria-hidden="true" /></button>}
        </div>
      </div>
      {editing === task.id && <form className="simple-task-schedule" onSubmit={event => { event.preventDefault(); void run(() => schedule(task.id, scheduledDate, time)); }}>
        <label>Dia<input type="date" required value={scheduledDate} onChange={event => setScheduledDate(event.target.value)} /></label>
        <label>Horário (opcional)<input type="time" value={time} onChange={event => setTime(event.target.value)} /></label>
        <button className="primary" disabled={saving}>Salvar</button>
        {task.scheduledDate && <button type="button" disabled={saving} onClick={() => void run(() => schedule(task.id, undefined))}>Voltar para a lista</button>}
        <button type="button" onClick={() => setEditing("")}>Cancelar</button>
      </form>}
    </article>;
  };
  return <div className="personal-page simple-agenda">
    <header className="telion-page-heading"><p className="telion-eyebrow">Uma coisa de cada vez</p><h1>Tarefas</h1><p className="muted">Anote primeiro. Depois escolha o dia e, se precisar, o horário.</p></header>
    <SimpleDatePicker date={date} onDateChange={onDateChange} />
    {error && <p className="personal-error" role="alert">{error}</p>}
    <section className="panel">
      <div className="personal-heading"><h2>Minha lista</h2><label>Espaço<select value={workspace} onChange={event => setWorkspace(event.target.value as TaskWorkspace)}>{Object.entries(taskWorkspaces).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div>
      <form className="simple-task-capture" onSubmit={add}><label htmlFor="simple-task-title">O que você precisa fazer?<input id="simple-task-title" required maxLength={1000} value={title} onChange={event => setTitle(event.target.value)} placeholder="Ex.: separar o livro para leitura" /></label><button className="primary" disabled={saving || !title.trim()}>Adicionar</button></form>
      <p className="muted">{inbox.length ? "Escolha o que entra no seu dia." : "Sua lista sem data está em dia. Adicione uma tarefa acima."}</p>
      {inbox.map(task => row(task, false))}
    </section>
    <section className="panel"><div className="personal-heading"><h2>{date === civilDate() ? "Meu dia" : "Neste dia"}</h2><span className="personal-badge">{dayTasks.filter(task => taskDoneOn(task, date)).length} de {dayTasks.length} feitas</span></div>
      {!dayTasks.length && <p className="muted">Dia livre por aqui. Use “Para este dia” na sua lista.</p>}
      {dayTasks.map(task => row(task, true))}
    </section>
    {otherDays.length > 0 && <details className="panel"><summary>Outros dias · {otherDays.length} tarefas</summary>{otherDays.map(task => row(task, false))}</details>}
    <p className="simple-agenda-note">Importação de listas, recorrências e outros detalhes ficam nas opções avançadas.</p>
  </div>;
}
