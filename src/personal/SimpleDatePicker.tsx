import { civilDate, addDays } from "./logic";
export function SimpleDatePicker({date,onDateChange}:{date:string;onDateChange:(date:string)=>void}) {
  const today = civilDate();
  return <div className="simple-date-picker" aria-label="Escolher dia"><button aria-pressed={date===today} onClick={()=>onDateChange(today)}>Hoje</button><button aria-pressed={date===addDays(today,1)} onClick={()=>onDateChange(addDays(today,1))}>Amanhã</button><label>Dia<input aria-label="Dia selecionado" type="date" value={date} onChange={e=>{if(e.target.value)onDateChange(e.target.value);}} /></label></div>;
}
