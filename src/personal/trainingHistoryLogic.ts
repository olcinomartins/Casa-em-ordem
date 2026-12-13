import type { PersonalData, Session } from "./domain";
import { civilDate } from "./logic";
import { validTaskDate } from "./taskLogic";

export function replaceTrainingHistory(data: PersonalData, original: Session, edited: Session) {
  if(!original.endedAt) throw new Error("Ajuste o treino em andamento pela própria sessão.");
  const index=data.sessions.findIndex(item=>item.id===original.id);
  if(index<0 || JSON.stringify(data.sessions[index])!==JSON.stringify(original)) throw new Error("Este treino mudou. Reabra o histórico antes de salvar.");
  if(!validTaskDate(edited.date)||edited.date>civilDate()) throw new Error("Escolha uma data válida até hoje.");
  const next=structuredClone(original);
  const shift=Date.parse(`${edited.date}T12:00:00Z`)-Date.parse(`${original.date}T12:00:00Z`);
  next.date=edited.date;
  next.startedAt=new Date(Date.parse(original.startedAt)+shift).toISOString();
  if(original.endedAt) next.endedAt=new Date(Date.parse(original.endedAt)+shift).toISOString();
  next.notes=edited.notes;
  next.sets=original.sets.map(set=>{
    const result=edited.sets.find(item=>item.exerciseId===set.exerciseId&&item.index===set.index);
    if(!result||typeof result.done!=="boolean"||!Number.isFinite(result.load)||result.load<0||!Number.isInteger(result.reps)||result.reps<0||(result.seconds!==undefined&&(!Number.isFinite(result.seconds)||result.seconds<0))) throw new Error("Confira cargas e repetições das séries.");
    return {...set,load:result.load,reps:result.reps,done:result.done,...(set.seconds!==undefined?{seconds:result.seconds??0}:{})};
  });
  data.sessions[index]=next;
}

export function removeTrainingHistory(data: PersonalData, original: Session) {
  const current=data.sessions.find(item=>item.id===original.id);
  if(!current||JSON.stringify(current)!==JSON.stringify(original)) throw new Error("Este treino mudou. Confira novamente antes de apagar.");
  data.sessions=data.sessions.filter(item=>item.id!==original.id);
}
