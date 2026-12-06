import { expect, it } from "vitest";
import { createGepetoTools, parseDayProposal } from "./gepeto";
import type { AgendaTask } from "./taskDomain";
const tasks: AgendaTask[] = [
  {id:"a",title:"Ler um livro",notes:"",workspace:"personal",project:"Leitura",assignee:"",status:"todo",priority:2},
  {id:"b",title:"Documento de teste",notes:"",workspace:"terum",project:"Trabalho",assignee:"",status:"todo",priority:2},
];
it("ferramenta só consulta o espaço autorizado, sem saúde/finanças", async () => {
  const tools = createGepetoTools({readTasks:()=>tasks,readWorkspace:()=>"personal",isEnabled:()=>true,onProposal:()=>{}});
  const result = await tools[0].execute({});
  expect(JSON.stringify(result)).toContain("Ler um livro"); expect(JSON.stringify(result)).not.toContain("Documento de teste");
});
it("desativar conexão bloqueia chamadas que já estavam registradas", async () => {
  const tools = createGepetoTools({readTasks:()=>tasks,readWorkspace:()=>"personal",isEnabled:()=>false,onProposal:()=>{}});
  await expect(tools[0].execute({})).rejects.toThrow("desativada");
});
it("proposta não escreve tarefas e requer revisão", async () => {
  let proposed: unknown; const before=JSON.stringify(tasks);
  const tools = createGepetoTools({readTasks:()=>tasks,readWorkspace:()=>"personal",isEnabled:()=>true,onProposal:p=>{proposed=p;}});
  const result=await tools[1].execute({date:"2026-12-07",items:[{taskId:"a",time:"09:00",endTime:"09:30"}]});
  expect(proposed).toBeDefined(); expect(JSON.stringify(tasks)).toBe(before); expect(result).toMatchObject({saved:false});
});
it("rejeita datas inválidas, outra área, repetição e horários invertidos", () => {
  for(const value of [
    {date:"2026-02-30",items:[{taskId:"a"}]},
    {date:"2026-12-07",items:[{taskId:"b"}]},
    {date:"2026-12-07",items:[{taskId:"a"},{taskId:"a"}]},
    {date:"2026-12-07",items:[{taskId:"a",time:"11:00",endTime:"10:00"}]},
  ]) expect(()=>parseDayProposal(value,tasks,"personal")).toThrow();
});
