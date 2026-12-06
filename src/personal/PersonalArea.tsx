import { useEffect, useState } from "react";
import { PersonalProvider, usePersonal } from "./PersonalProvider";
import { CarePage } from "./CarePage";
import { TrainingPage } from "./TrainingPage";
import { AgendaPage } from "./AgendaPage";
import { GepetoPanel } from "./GepetoPanel";
import { tasksForDate, taskDoneOn, toggleTaskDone } from "./taskLogic";
import { taskWorkspaces, type TaskWorkspace } from "./taskDomain";
import { careOccurrences, civilDate } from "./logic";
import { periods } from "./domain";
export type PersonalPage = "day" | "care" | "training" | "agenda";
export function PersonalArea({ owner, page, navigate }: { owner: string; page: PersonalPage; navigate: (page: PersonalPage) => void }) {
  const [today, setToday] = useState(civilDate());
  useEffect(() => {
    const refresh = () => setToday(civilDate());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh); document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  return <PersonalProvider key={owner} owner={owner}>
    {page === "day" ? <MyDay today={today} navigate={navigate} /> : page === "care" ? <CarePage key={today} date={undefined} /> : page === "agenda" ? <><GepetoPanel/><AgendaPage date={today}/></> : <TrainingPage key={today} date={today} />}
  </PersonalProvider>;
}
function MyDay({ today, navigate }: { today: string; navigate: (page: PersonalPage) => void }) {
  const { data, update, saving } = usePersonal();
  const [error, setError] = useState("");
  const [workspace,setWorkspace]=useState<TaskWorkspace>("personal");
  const tasks=tasksForDate(data.tasks??[],today,workspace);
  const occurrences = careOccurrences(data.routines, today);
  const done = occurrences.filter(o => data.entries.some(e => e.id === o.key && e.status === "done")).length;
  const pending = occurrences.filter(o => !data.entries.some(e => e.id === o.key));
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const workouts = data.workouts.filter(w => !w.archived && w.weekdays.includes(weekday));
  const sessions = data.sessions.filter(s => s.date === today);
  return <div className="personal-page"><section className="panel personal-welcome"><p className="muted">{new Date(`${today}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Fortaleza" })}</p><h1>Meu Dia</h1><p>Uma visão simples da sua rotina de hoje.</p>
    <div className="personal-stats"><div><strong>{occurrences.length}</strong><span>Atividades programadas</span></div><div><strong>{done}</strong><span>Realizados</span></div><div><strong>{pending.length}</strong><span>Pendentes</span></div><div><strong>{occurrences.length ? Math.round(done / occurrences.length * 100) : 0}%</strong><span>Conclusão das atividades</span></div></div>
    <progress max={occurrences.length || 1} value={done} aria-label="Conclusão das atividades de hoje" />
  </section>
  {error && <p role="alert" className="personal-error">{error}</p>}
  <section className="panel"><div className="personal-heading"><h2>Minha agenda de hoje</h2><button onClick={()=>navigate("agenda")}>Planejar na Agenda</button></div><label>Espaço<select value={workspace} onChange={e=>setWorkspace(e.target.value as TaskWorkspace)}>{Object.entries(taskWorkspaces).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><p className="muted">{tasks.filter(t=>taskDoneOn(t,today)).length} de {tasks.length} tarefas concluídas · {(data.tasks??[]).filter(t=>t.workspace===workspace&&!t.archived&&!t.scheduledDate&&!t.recurrence&&t.status!=="done").length} sem data para organizar</p>{!tasks.length&&<p>Nenhuma tarefa marcada para hoje neste espaço.</p>}{tasks.map(task=><div className="personal-day-item" key={task.id}><div><strong>{task.title}</strong><small>{task.time??"Sem horário"} · {task.project}{task.assignee?` · ${task.assignee}`:""}</small></div><button disabled={saving} onClick={()=>{setError("");void update(draft=>{draft.tasks=toggleTaskDone(draft.tasks??[],task.id,today);}).catch(e=>setError(e.message));}}>{taskDoneOn(task,today)?"Reabrir":"Concluir"}</button></div>)}</section>
  <div className="personal-grid"><section className="panel"><div className="personal-heading"><h2>Rotinas de hoje</h2><button onClick={() => navigate("care")}>Ver rotinas</button></div>
    {!occurrences.length && <p className="muted">Nenhuma atividade programada. Organize suas frentes em Rotinas pessoais.</p>}
    {Object.entries(periods).map(([period, label]) => <section key={period}><h3>{label}</h3>{occurrences.filter(o => o.plan.period === period).map(o => {
      const entry = data.entries.find(e => e.id === o.key);
      return <div className="personal-day-item" key={o.key}><div><strong>{o.plan.name}</strong><small>{o.time} · {o.plan.category}</small><small>{o.plan.dose} {o.plan.instructions}</small></div>{entry ? <span className="personal-badge">{entry.status === "done" ? "Realizado" : "Não realizado"}</span> : <button disabled={saving} onClick={() => {
        setError(""); void update(draft => { if (!draft.entries.some(e => e.id === o.key)) draft.entries.push({ id: o.key, routineId: o.routineId, date: today, time: o.time, name: o.plan.name, status: "done", performedAt: new Date().toISOString(), notes: "" }); }).catch(e => setError(e.message));
      }}>Concluir</button>}</div>;
    })}</section>)}
  </section><section className="panel"><div className="personal-heading"><h2>Treino do dia</h2><button onClick={() => navigate("training")}>Abrir treinos</button></div>
    {!workouts.length && <p className="muted">Sem ficha programada para hoje. Você pode iniciar outra ficha em Treinos.</p>}
    {workouts.map(w => <article className="personal-exercise" key={w.id}><h3>{w.name}</h3><p>{w.muscle} · {w.exercises.length} exercício(s)</p><span className="personal-badge">{sessions.some(s => s.workoutId === w.id && s.endedAt) ? "Realizado" : sessions.some(s => s.workoutId === w.id) ? "Em andamento" : "Programado"}</span></article>)}
    {data.sessions.some(s => !s.endedAt) && <button onClick={() => navigate("training")}>Retomar sessão em andamento</button>}
    <p className="muted">{sessions.filter(s => s.endedAt).length} sessão(ões) finalizada(s) hoje.</p>
  </section></div></div>;
}
