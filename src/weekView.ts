export function shiftDay(date:string,days:number){const value=new Date(`${date}T12:00:00Z`);value.setUTCDate(value.getUTCDate()+days);return value.toISOString().slice(0,10);}
export function weekDates(selected:string):string[]{const day=new Date(`${selected}T12:00:00Z`).getUTCDay();const monday=shiftDay(selected,-((day+6)%7));return Array.from({length:7},(_,i)=>shiftDay(monday,i));}
