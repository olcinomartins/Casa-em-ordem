import { civilDate, addDays } from "./logic";
import { CalendarDays } from "lucide-react";
export function SimpleDatePicker({date,onDateChange}:{date:string;onDateChange:(date:string)=>void}) {
  const today = civilDate();
  const [year,month,day]=date.split("-");
  const monthLabel=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][Number(month)-1];
  return <div className="simple-date-picker" aria-label="Escolher dia"><button aria-pressed={date===today} onClick={()=>onDateChange(today)}>Hoje</button><button aria-pressed={date===addDays(today,1)} onClick={()=>onDateChange(addDays(today,1))}>Amanhã</button><label className="compact-date" title="Escolher data"><CalendarDays size={16} aria-hidden="true"/><span aria-hidden="true">{day}/{monthLabel}/{year.slice(-2)}</span><input aria-label="Escolher data" type="date" value={date} onChange={e=>{if(e.target.value)onDateChange(e.target.value);}} /></label></div>;
}
