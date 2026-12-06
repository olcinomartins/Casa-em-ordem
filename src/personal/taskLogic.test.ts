import { describe, expect, it } from 'vitest';
import { tasksForDate, toggleTaskDone, taskDoneOn, validateAgendaTasks } from './taskLogic';
import type { AgendaTask } from './taskDomain';
const task: AgendaTask = {id:'a',title:'Revisar minuta',notes:'',workspace:'terum',project:'Projeto teste',assignee:'',status:'todo',priority:2,scheduledDate:'2026-12-07'};
describe('agenda',()=>{
 it('filtra data e espaço',()=>{expect(tasksForDate([task],'2026-12-07','personal')).toEqual([]);expect(tasksForDate([task],'2026-12-07')).toHaveLength(1)});
 it('preserva conclusões de recorrências passadas',()=>{const r={...task,recurrence:{kind:'interval' as const,start:'2026-12-07',weekdays:[],intervalDays:21}};const a=toggleTaskDone([r],'a','2026-12-07');expect(taskDoneOn(a[0],'2026-12-07')).toBe(true);expect(taskDoneOn(a[0],'2026-12-28')).toBe(false);expect(tasksForDate(a,'2026-12-28')).toHaveLength(1)});
 it('impede conclusão antes da dependência',()=>{expect(()=>toggleTaskDone([task,{...task,id:'b',blockedBy:['a']}],'b','2026-12-07')).toThrow();});
 it('rejeita datas e dependências inválidas',()=>{expect(()=>validateAgendaTasks([{...task,scheduledDate:'2026-02-31'}])).toThrow();expect(()=>validateAgendaTasks([{...task,blockedBy:['missing']}])).toThrow()});
});

it('rejeita término sem início ou fora da ordem',()=>{expect(()=>validateAgendaTasks([{...task,time:'12:00',endTime:'11:00'}])).toThrow();expect(()=>validateAgendaTasks([{...task,endTime:'13:00'}])).toThrow();});
