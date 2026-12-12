import { useEffect, useState } from "react";
import { PersonalProvider, usePersonal } from "./PersonalProvider";
import { CarePage } from "./CarePage";
import { TrainingPage } from "./TrainingPage";
import { AgendaPage } from "./AgendaPage";
import { SimpleCarePage } from "./SimpleCarePage";
import { SimpleTrainingPage } from "./SimpleTrainingPage";
import { SimpleAgendaPage } from "./SimpleAgendaPage";
import { SimpleDatePicker } from "./SimpleDatePicker";
import { GepetoPanel } from "./GepetoPanel";
import { tasksForDate, taskDoneOn, toggleTaskDone } from "./taskLogic";
import { careOccurrences, civilDate } from "./logic";
import "./simple-flows.css";
import { isSessionComplete } from "./trainingProgress";
export type PersonalPage = "day" | "care" | "training" | "agenda";
type Props={owner:string;page:PersonalPage;navigate:(page:PersonalPage)=>void;paymentCount?:(date:string)=>number;onOpenPayments?:()=>void};
export function PersonalArea({owner,page,navigate,paymentCount,onOpenPayments}:Props) {
 const [date,setDate]=useState(civilDate());
 const [advanced,setAdvanced]=useState(false);
 useEffect(()=>setAdvanced(false),[page]);
 useEffect(()=>{
  let previous=civilDate();
  const refresh=()=>{const next=civilDate();if(next!==previous){setDate(selected=>selected===previous?next:selected);previous=next;}};
  const timer=window.setInterval(refresh,15000);
  window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
  return()=>{clearInterval(timer);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};
 },[]);
 const dateProps={date,onDateChange:setDate};
 return <PersonalProvider key={owner} owner={owner}>
  {page!=="day"&&<div className="simple-advanced"><button aria-pressed={advanced} onClick={()=>setAdvanced(value=>!value)}>{advanced?"Voltar ao modo simples":"Opções avançadas"}</button></div>}
  {page==="day"?<MyDay {...dateProps} navigate={navigate} paymentCount={paymentCount?.(date)} onOpenPayments={onOpenPayments}/>
   :page==="care"?advanced?<CarePage {...dateProps}/>:<SimpleCarePage {...dateProps}/>
   :page==="training"?advanced?<TrainingPage {...dateProps}/>:<SimpleTrainingPage {...dateProps}/>
   :advanced?<><AgendaPage {...dateProps}/><GepetoPanel/></>:<SimpleAgendaPage {...dateProps}/>}
 </PersonalProvider>;
}
function MyDay({date,onDateChange,navigate,paymentCount,onOpenPayments}:{date:string;onDateChange:(date:string)=>void;navigate:Props["navigate"];paymentCount?:number;onOpenPayments?:()=>void}) {
 const {data,update,saving}=usePersonal();
 const [error,setError]=useState("");
 const tasks=tasksForDate(data.tasks??[],date);
 const routines=careOccurrences(data.routines,date);
 const taskDone=tasks.filter(task=>taskDoneOn(task,date)).length;
 const routineDone=routines.filter(item=>data.entries.some(entry=>entry.id===item.key&&entry.status==="done")).length;
 const sessions=data.sessions.filter(session=>session.date===date);
 const workoutDone=sessions.some(session=>session.endedAt&&isSessionComplete(session));
 const active=data.sessions.find(session=>!session.endedAt&&session.date===date);
 const weekday=new Date(`${date}T12:00:00Z`).getUTCDay();
 const planned=data.workouts.filter(workout=>!workout.archived&&workout.weekdays.includes(weekday));
 const trainingExpected=planned.length>0||sessions.length>0;
 const total=tasks.length+routines.length+(trainingExpected?1:0);
 const done=taskDone+routineDone+(workoutDone?1:0);
 const label=new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",timeZone:"America/Fortaleza"});
 const act=(fn:Parameters<typeof update>[0])=>{setError("");void update(fn).catch(cause=>setError(cause instanceof Error?cause.message:"Não foi possível salvar."));};
 return <div className="personal-page simple-home">
  <header className="telion-page-heading"><p className="telion-eyebrow">Um passo de cada vez</p><h1>Meu Dia</h1><p>O essencial para acompanhar seu dia.</p></header>
  <SimpleDatePicker date={date} onDateChange={onDateChange}/>
  <section className="panel simple-progress"><div className="personal-heading"><div><p className="telion-eyebrow">{label}</p><h2>{done} de {total} concluídos</h2></div><span>{total?Math.round(done/total*100):0}%</span></div><progress value={done} max={total||1} aria-label="Progresso do dia"/><p className="muted">{total?"Marque suas atividades abaixo ou abra cada área.":"Escolha tarefas e adicione seus exemplos de rotina e treino para começar."}</p></section>
  {error&&<p role="alert" className="personal-error">{error}</p>}
  <div className="simple-highlights">
   <section className="panel"><div className="personal-heading"><h2>Rotinas</h2><button onClick={()=>navigate("care")}>Ver todas</button></div><p className="muted">{routineDone}/{routines.length} feitas</p>
    {!routines.length&&<button onClick={()=>navigate("care")}>Adicionar exemplos de rotina</button>}
    {routines.map(item=>{const entry=data.entries.find(entry=>entry.id===item.key);return <div className="simple-check-row" key={item.key}><div><strong>{item.plan.name}</strong><small>{item.time||"Sem horário fixo"} · {entry?.status==="done"?"Feito":entry?"Não fiz":"Pendente"}</small></div><button className="compact-icon" title={entry?.status==="done"?"Desfazer":"Feito"} aria-label={`${entry?.status==="done"?"Desfazer":"Feito"}: ${item.plan.name}`} disabled={saving||date>civilDate()} onClick={()=>act(draft=>{const previous=draft.entries.find(value=>value.id===item.key);draft.entries=draft.entries.filter(entry=>entry.id!==item.key);if(previous?.status!=="done")draft.entries.push({id:item.key,routineId:item.routineId,date,time:item.time,name:previous?.name??item.plan.name,status:"done",performedAt:date===civilDate()?new Date().toISOString():"",notes:previous?.notes??""});})}>{entry?.status==="done"?"↶":"✓"}</button></div>;})}
   </section>
   <section className="panel"><div className="personal-heading"><h2>Treino</h2><button onClick={()=>navigate("training")}>Abrir</button></div><h3>{active?.workout.name??sessions[0]?.workout.name??planned[0]?.name??"Escolha sua ficha"}</h3><p>{workoutDone?"Feito neste dia":sessions.some(session=>!session.endedAt)?"Em andamento":sessions.length?"Sessão encerrada incompleta":planned.length?"Ainda não realizado":"Sem treino marcado"}</p><button className="primary" onClick={()=>navigate("training")}>{active?"Continuar treino":"Ver treino"}</button></section>
   <section className="panel"><div className="personal-heading"><h2>Tarefas</h2><button onClick={()=>navigate("agenda")}>Escolher tarefas</button></div><p className="muted">{taskDone}/{tasks.length} feitas</p>
    {!tasks.length&&<p>Traga uma tarefa da sua lista para este dia.</p>}
    {tasks.map(task=><div className="simple-check-row" key={task.id}><div><strong>{task.title}</strong><small>{task.time||"Sem horário"} · {taskDoneOn(task,date)?"Feito":"Pendente"}</small></div><button className="compact-icon" title={taskDoneOn(task,date)?"Desfazer":"Feito"} aria-label={`${taskDoneOn(task,date)?"Desfazer":"Feito"}: ${task.title}`} disabled={saving} onClick={()=>act(draft=>{draft.tasks=toggleTaskDone(draft.tasks??[],task.id,date);})}>{taskDoneOn(task,date)?"↶":"✓"}</button></div>)}
   </section>
   <section className="panel"><p className="telion-eyebrow">Segunda a domingo · semana selecionada</p><h2>Pagamentos da semana</h2><p className="simple-payment-count">{paymentCount??"—"}</p><p>{paymentCount===1?"pagamento para fazer":"pagamentos para fazer"}</p><button onClick={onOpenPayments} disabled={!onOpenPayments}>Ver pagamentos</button></section>
  </div>
 </div>;
}
