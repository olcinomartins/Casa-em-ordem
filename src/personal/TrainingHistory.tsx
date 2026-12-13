import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { Session, SetResult } from "./domain";
import { civilDate } from "./logic";
import { usePersonal } from "./PersonalProvider";
import { isSessionComplete } from "./trainingProgress";
import { historySets } from "./simpleTrainingLogic";
import { removeTrainingHistory, replaceTrainingHistory } from "./trainingHistoryLogic";

export function TrainingHistory({date}:{date:string}) {
  const {data,update,saving}=usePersonal();
  const [edit,setEdit]=useState<{original:Session;draft:Session}>();
  const [deleting,setDeleting]=useState<Session>();
  const [deleted,setDeleted]=useState<Session>();
  const [error,setError]=useState("");
  const [showAll,setShowAll]=useState(false);
  const rows=data.sessions.filter(item=>item.date<=date).sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt));
  const save=async(fn:Parameters<typeof update>[0])=>{setError("");try{await update(fn);return true;}catch(cause){setError(cause instanceof Error?cause.message:"Não foi possível salvar.");return false;}};
  const patch=(exerciseId:string,index:number,change:Partial<SetResult>)=>setEdit(current=>current&&({...current,draft:{...current.draft,sets:current.draft.sets.map(set=>set.exerciseId===exerciseId&&set.index===index?{...set,...change}:set)}}));
  return <section className="panel training-history"><h2>Histórico de treinos</h2>
    {error&&<p role="alert" className="personal-error">{error}</p>}
    {deleted&&<div className="training-history-notice" role="status"><span>Treino apagado.</span><button disabled={saving} onClick={()=>void save(draft=>{if(draft.sessions.some(item=>item.id===deleted.id))throw new Error("Este registro já existe.");if(!deleted.endedAt&&draft.sessions.some(item=>!item.endedAt))throw new Error("Finalize a sessão em andamento antes de restaurar esta.");draft.sessions.push(structuredClone(deleted));}).then(ok=>{if(ok)setDeleted(undefined);})}>Desfazer</button></div>}
    {(showAll?rows:rows.slice(0,12)).map(session=><details key={session.id}><summary>{session.date.split('-').reverse().join('/')} · {session.workout.name} · {!session.endedAt?'Em andamento':isSessionComplete(session)?'Concluído':'Parcial'}</summary>
      <div className="training-history-actions"><button disabled={saving||!session.endedAt} title={session.endedAt?'Editar registro':'Ajuste as séries pela sessão em andamento'} aria-label={`Editar treino ${session.workout.name} de ${session.date}`} onClick={()=>{setEdit({original:structuredClone(session),draft:structuredClone(session)});setDeleting(undefined);}}><Pencil size={16}/> Editar</button><button disabled={saving} aria-label={`Apagar treino ${session.workout.name} de ${session.date}`} onClick={()=>{setDeleting(structuredClone(session));setEdit(undefined);}}><Trash2 size={16}/> Apagar</button></div>
      {deleting?.id===session.id&&<div className="training-history-notice"><span>Apagar este registro e suas séries?</span><button disabled={saving} onClick={()=>void save(draft=>removeTrainingHistory(draft,deleting)).then(ok=>{if(ok){setDeleted(deleting);setDeleting(undefined);}})}>Apagar</button><button disabled={saving} onClick={()=>setDeleting(undefined)}>Cancelar</button></div>}
      {edit?.original.id===session.id?<form onSubmit={event=>{event.preventDefault();void save(draft=>replaceTrainingHistory(draft,edit.original,edit.draft)).then(ok=>{if(ok)setEdit(undefined);});}}>
        <label>Data<input type="date" required max={civilDate()} value={edit.draft.date} onChange={event=>setEdit({...edit,draft:{...edit.draft,date:event.target.value}})}/></label>
        {edit.draft.workout.exercises.map(exercise=><fieldset key={exercise.id}><legend>{exercise.name}</legend>{edit.draft.sets.filter(set=>set.exerciseId===exercise.id).map(set=><div className="history-set-row" key={set.index}><span>{set.index+1}</span><label>Kg<input aria-label={`Carga de ${exercise.name}, série ${set.index+1}`} type="number" min="0" step="any" required value={set.load} onChange={event=>patch(set.exerciseId,set.index,{load:Number(event.target.value)})}/></label><label>{set.seconds!==undefined?'Segundos':'Reps'}<input aria-label={`Resultado de ${exercise.name}, série ${set.index+1}`} type="number" min="0" step="1" required value={set.seconds??set.reps} onChange={event=>patch(set.exerciseId,set.index,set.seconds!==undefined?{seconds:Number(event.target.value)}:{reps:Number(event.target.value)})}/></label><label className="history-done">Feita<input type="checkbox" checked={set.done} onChange={event=>patch(set.exerciseId,set.index,{done:event.target.checked})}/></label></div>)}</fieldset>)}
        <label>Observações<textarea value={edit.draft.notes} onChange={event=>setEdit({...edit,draft:{...edit.draft,notes:event.target.value}})}/></label><div className="training-history-actions"><button className="primary" disabled={saving}>Salvar</button><button type="button" disabled={saving} onClick={()=>setEdit(undefined)}>Cancelar</button></div>
      </form>:<>{session.workout.exercises.map(exercise=><p key={exercise.id}><strong>{exercise.name}</strong> · {historySets(session,exercise).map(set=>`${set.load} kg × ${set.seconds!==undefined?`${set.seconds}s`:set.reps}`).join(' · ')||'Sem séries realizadas'}</p>)}{session.notes&&<p>{session.notes}</p>}</>}
    </details>)}
    {!rows.length&&<p className="muted">Nenhum treino registrado até este dia.</p>}
    {rows.length>12&&!showAll&&<button onClick={()=>setShowAll(true)}>Ver todos ({rows.length})</button>}
  </section>;
}
