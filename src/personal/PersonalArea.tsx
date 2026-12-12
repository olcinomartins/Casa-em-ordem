import { useEffect, useState } from "react";
import { PersonalProvider, usePersonal } from "./PersonalProvider";
import { CarePage } from "./CarePage";
import { TrainingPage } from "./TrainingPage";
import { AgendaPage } from "./AgendaPage";
import { SimpleCarePage } from "./SimpleCarePage";
import { SimpleTrainingPage } from "./SimpleTrainingPage";
import { SimpleAgendaPage } from "./SimpleAgendaPage";
import { GepetoPanel } from "./GepetoPanel";
import { tasksForDate, taskDoneOn, toggleTaskDone } from "./taskLogic";
import { careOccurrences, civilDate } from "./logic";
import "./simple-flows.css";
import { dayTrainingProgress } from "./simpleTrainingLogic";
import { routineTitle } from "./routineExamples";
import type { PersonalSyncNotice } from "./syncNotice";
export type PersonalPage = "day" | "care" | "training" | "agenda";
type Props={owner:string;page:PersonalPage;date:string;onDateChange:(date:string)=>void;navigate:(page:PersonalPage)=>void;paymentCount?:(date:string)=>number;onOpenPayments?:()=>void;onSyncChange?:(notice:PersonalSyncNotice)=>void;agendaView?:boolean;sharedTaskCounts?:(date:string)=>{total:number;done:number};shoppingCount?:number;onOpenShopping?:()=>void};
export function PersonalArea({owner,page,navigate,paymentCount,onOpenPayments,onSyncChange,agendaView,sharedTaskCounts,shoppingCount,onOpenShopping,date,onDateChange}:Props) {
 const [advanced,setAdvanced]=useState(false);
 useEffect(()=>setAdvanced(false),[page,agendaView]);
 const dateProps={date,onDateChange};
 return <PersonalProvider key={owner} owner={owner} onSyncChange={onSyncChange}>
  {page!=="day"&&<div className="simple-advanced"><button aria-pressed={advanced} onClick={()=>setAdvanced(value=>!value)}>{advanced?"Voltar ao modo simples":"Opções avançadas"}</button></div>}
  {page==="day"?<MyDay {...dateProps} navigate={navigate} paymentCount={paymentCount?.(date)} onOpenPayments={onOpenPayments} sharedTasks={sharedTaskCounts?.(date)} shoppingCount={shoppingCount} onOpenShopping={onOpenShopping}/>
   :page==="care"?advanced?<CarePage {...dateProps}/>:<SimpleCarePage {...dateProps}/>
   :page==="training"?advanced?<TrainingPage {...dateProps}/>:<SimpleTrainingPage {...dateProps}/>
   :advanced||agendaView?<><AgendaPage {...dateProps}/><GepetoPanel/></>:<SimpleAgendaPage {...dateProps}/>}
 </PersonalProvider>;
}
function MyDay({date,navigate,paymentCount,onOpenPayments,sharedTasks,shoppingCount,onOpenShopping}:{date:string;onDateChange:(date:string)=>void;navigate:Props["navigate"];paymentCount?:number;onOpenPayments?:()=>void;sharedTasks?:{total:number;done:number};shoppingCount?:number;onOpenShopping?:()=>void}) {
 const {data,update,saving}=usePersonal();
 const [error,setError]=useState("");
 const tasks=tasksForDate(data.tasks??[],date);
 const routines=careOccurrences(data.routines,date);
 const taskDone=tasks.filter(task=>taskDoneOn(task,date)).length;
 const routineDone=routines.filter(item=>data.entries.some(entry=>entry.id===item.key&&entry.status==="done")).length;
 const sessions=data.sessions.filter(session=>session.date===date);
 const trainingProgress=dayTrainingProgress(data,date);
 const workoutDone=trainingProgress.complete;
 const active=data.sessions.find(session=>!session.endedAt&&session.date===date);
 const weekday=new Date(`${date}T12:00:00Z`).getUTCDay();
 const dayPlan=data.trainingDays?.find(item=>item.date===date);
 const planned=data.workouts.filter(workout=>!workout.archived&&(dayPlan?.kind==="workout"?workout.id===dayPlan.workoutId:dayPlan?.kind==="rest"?false:workout.weekdays.includes(weekday)));
 const trainingExpected=trainingProgress.expected;
 const total=tasks.length+routines.length+(trainingExpected?1:0)+(sharedTasks?.total??0);
 const done=taskDone+routineDone+(workoutDone?1:0)+(sharedTasks?.done??0);
 const label=new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",timeZone:"America/Fortaleza"});
 const act=(fn:Parameters<typeof update>[0])=>{setError("");void update(fn).catch(cause=>setError(cause instanceof Error?cause.message:"Não foi possível salvar."));};
 return <div className="personal-page simple-home">
  <section className="panel simple-progress"><div className="personal-heading"><div><p className="telion-eyebrow">{label}</p><h2>{done} de {total} concluídos</h2></div><span>{total?Math.round(done/total*100):0}%</span></div><progress value={done} max={total||1} aria-label="Progresso do dia"/><p className="muted">{total?"Marque suas atividades abaixo ou abra cada área.":"Escolha tarefas e adicione seus exemplos de rotina e treino para começar."}</p></section>
  {error&&<p role="alert" className="personal-error">{error}</p>}
  <div className="simple-highlights">
   <section className="panel"><div className="personal-heading"><h2>Rotinas</h2><button onClick={()=>navigate("care")}>Ver todas</button></div><p className="muted">{routineDone}/{routines.length} feitas</p>
    {!routines.length&&<button onClick={()=>navigate("care")}>Adicionar exemplos de rotina</button>}
    {routines.map(item=>{const entry=data.entries.find(entry=>entry.id===item.key);return <div className="simple-check-row" key={item.key}><div><strong>{routineTitle(item.plan.name)}</strong><small>{item.time&&`${item.time} · `} {entry?.status==="done"?"Feito":entry?"Não fiz":"Pendente"}</small></div><button className="compact-icon" title={entry?.status==="done"?"Desfazer":"Feito"} aria-label={`${entry?.status==="done"?"Desfazer":"Feito"}: ${item.plan.name}`} disabled={saving||date>civilDate()} onClick={()=>act(draft=>{const previous=draft.entries.find(value=>value.id===item.key);draft.entries=draft.entries.filter(entry=>entry.id!==item.key);if(previous?.status!=="done")draft.entries.push({id:item.key,routineId:item.routineId,date,time:item.time,name:previous?.name??item.plan.name,status:"done",performedAt:date===civilDate()?new Date().toISOString():"",notes:previous?.notes??""});})}>{entry?.status==="done"?"↶":"✓"}</button></div>;})}
   </section>
   <section className="panel"><div className="personal-heading"><h2>Treino</h2><button onClick={()=>navigate("training")}>Abrir</button></div><h3>{active?.workout.name??sessions[0]?.workout.name??planned[0]?.name??(dayPlan?.kind==="rest"?"Descanso":"Escolha sua ficha")}</h3><p>{workoutDone?"Feito neste dia":sessions.some(session=>!session.endedAt)?"Em andamento":sessions.length?"Sessão encerrada incompleta":dayPlan?.kind==="rest"?"Dia sem treino · sem pendência":dayPlan?.kind==="workout"?"Ainda não realizado":"Escolha uma ficha no dia em que for treinar"}</p><button className="primary" onClick={()=>navigate("training")}>{active?"Continuar treino":"Ver treino"}</button></section>
   <section className="panel"><div className="personal-heading"><h2>Tarefas</h2><button onClick={()=>navigate("agenda")}>Abrir</button></div><p className="muted">{taskDone+(sharedTasks?.done??0)}/{tasks.length+(sharedTasks?.total??0)} feitas</p>
    {!!sharedTasks?.total&&<div className="simple-check-row"><span>Casa · {sharedTasks.done}/{sharedTasks.total}</span><button onClick={()=>navigate("agenda")}>Ver</button></div>}
    {onOpenShopping&&<div className="simple-check-row"><span>Compras · {shoppingCount??0} itens pendentes</span><button onClick={onOpenShopping}>Ver</button></div>}
    {!tasks.length&&!sharedTasks?.total&&<p>Traga uma tarefa da sua lista para este dia.</p>}
    {tasks.map(task=><div className="simple-check-row" key={task.id}><div><strong>{task.title}</strong><small>{task.time||"Sem horário"} · {taskDoneOn(task,date)?"Feito":"Pendente"}</small></div><button className="compact-icon" title={taskDoneOn(task,date)?"Desfazer":"Feito"} aria-label={`${taskDoneOn(task,date)?"Desfazer":"Feito"}: ${task.title}`} disabled={saving} onClick={()=>act(draft=>{draft.tasks=toggleTaskDone(draft.tasks??[],task.id,date);})}>{taskDoneOn(task,date)?"↶":"✓"}</button></div>)}
   </section>
   <section className="panel"><p className="telion-eyebrow">Segunda a domingo · semana selecionada</p><h2>Pagamentos da semana</h2><p className="simple-payment-count">{paymentCount??"—"}</p><p>{paymentCount===1?"pagamento para fazer":"pagamentos para fazer"}</p><button onClick={onOpenPayments} disabled={!onOpenPayments}>Ver pagamentos</button></section>
  </div>
 </div>;
}
