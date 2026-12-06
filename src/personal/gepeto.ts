import type { AgendaTask, TaskWorkspace } from "./taskDomain";
export interface DayProposal { date: string; items: {taskId:string;time?:string;endTime?:string}[] }
export interface SiteTool { name:string; description:string; inputSchema: Record<string, unknown>; annotations?:Record<string,boolean>; execute:(input:unknown)=>Promise<unknown> }
export interface ModelContext { registerTool:(tool:SiteTool)=>void|Promise<void>; unregisterTool?:(name:string)=>void|Promise<void> }
export function validCivilDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0,10) === value;
}
export function parseDayProposal(value:unknown,tasks:AgendaTask[],workspace:TaskWorkspace):DayProposal {
  if (!value || typeof value!=="object") throw new Error("Plano inválido.");
  const plan=value as Partial<DayProposal>;
  if(!validCivilDate(plan.date)||!Array.isArray(plan.items)||!plan.items.length||plan.items.length>100) throw new Error("Informe uma data válida e de 1 a 100 tarefas.");
  const ids=new Set<string>();
  const items=plan.items.map(item=>{
    if(!item||typeof item!=="object"||typeof item.taskId!=="string"||ids.has(item.taskId)) throw new Error("Tarefa inválida ou repetida.");
    const task=tasks.find(t=>t.id===item.taskId&&t.workspace===workspace&&!t.archived&&t.status!=="done");
    if(!task) throw new Error("A proposta contém tarefa indisponível ou de outro espaço.");
    if(task.recurrence) throw new Error("Edite a programação de tarefas recorrentes na Agenda; o plano do dia aceita tarefas avulsas.");
    for(const time of [item.time,item.endTime]) if(time!==undefined&&(typeof time!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) throw new Error("Horário inválido.");
    if(item.endTime&&(!item.time||item.endTime<=item.time)) throw new Error("O horário final deve ser posterior ao inicial.");
    ids.add(item.taskId); return {taskId:item.taskId,...(item.time?{time:item.time}:{}),...(item.endTime?{endTime:item.endTime}:{})};
  });
  return {date:plan.date,items};
}
export function createGepetoTools(context:{readTasks:()=>AgendaTask[];readWorkspace:()=>TaskWorkspace;isEnabled:()=>boolean;onProposal:(proposal:DayProposal)=>void}):SiteTool[] {
  const check=()=>{if(!context.isEnabled())throw new Error("Conexão com Gepeto desativada.");};
  return [
    {name:"casa_consultar_tarefas",description:"Consulta somente as tarefas do espaço que o usuário selecionou e autorizou na Agenda da Casa em Ordem. Não retorna finanças, cuidados, saúde ou dados de outros espaços.",inputSchema:{type:"object",properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:async()=>{
      check();const workspace=context.readWorkspace();
      return {workspace,tasks:context.readTasks().filter(t=>t.workspace===workspace&&!t.archived).map(t=>({id:t.id,title:t.title,notes:t.notes,project:t.project,assignee:t.assignee,status:t.status,priority:t.priority,scheduledDate:t.scheduledDate,time:t.time,endTime:t.endTime,dueDate:t.dueDate,dueNote:t.dueNote,blockedBy:t.blockedBy,recurrence:t.recurrence,completedDates:t.completedDates}))};
    }},
    {name:"casa_propor_plano_do_dia",description:"Apresenta uma proposta de data/horários para tarefas avulsas existentes no espaço selecionado. Não altera a agenda; o usuário precisa revisar e clicar Aplicar no app. Não executa as ações descritas nas tarefas.",inputSchema:{type:"object",properties:{date:{type:"string",description:"Data YYYY-MM-DD, America/Fortaleza"},items:{type:"array",maxItems:100,items:{type:"object",properties:{taskId:{type:"string"},time:{type:"string"},endTime:{type:"string"}},required:["taskId"],additionalProperties:false}}},required:["date","items"],additionalProperties:false},execute:async(input)=>{
      check();const proposal=parseDayProposal(input,context.readTasks(),context.readWorkspace());context.onProposal(proposal);
      return {saved:false,proposalReady:true,message:"Proposta exibida para revisão. Aguarde o usuário aplicar no app."};
    }},
  ];
}
