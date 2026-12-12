import { expect, it, vi } from "vitest";
import { createSeed } from "./seed";
import { readFamilyOnSignIn } from "./familyRecovery";
it("preserva pendências antes de adotar remoto em uma nova abertura", async () => {
  const local = createSeed(); local.lastSavedAt = "local-unsent";
  const remote = createSeed(); remote.lastSavedAt = "remote";
  const preserve = vi.fn(async () => {});
  const result = await readFamilyOnSignIn({pending:true,readLocal:async()=>local,readRecovery:async()=>undefined,preserve,readRemote:async()=>{expect(preserve).toHaveBeenCalledWith(local);return remote;},isCurrent:()=>true});
  expect(result?.remote).toBe(remote);
  expect(result?.recovery).toBe(local);
  expect(local.lastSavedAt).toBe("local-unsent");
});
it("mantém o checkpoint se a rede falhar e não consulta remoto se preservar falhar", async () => {
  const local=createSeed(); const preserve=vi.fn(async()=>{});
  await expect(readFamilyOnSignIn({pending:true,readLocal:async()=>local,readRecovery:async()=>undefined,preserve,readRemote:async()=>{throw new Error("offline");},isCurrent:()=>true})).rejects.toThrow("offline");
  expect(preserve).toHaveBeenCalledWith(local);
  const readRemote=vi.fn(async()=>local);
  await expect(readFamilyOnSignIn({pending:true,readLocal:async()=>local,readRecovery:async()=>undefined,preserve:async()=>{throw new Error("quota");},readRemote,isCurrent:()=>true})).rejects.toThrow("quota");
  expect(readRemote).not.toHaveBeenCalled();
});
it("mantém recuperação anterior A ao preservar nova pendência B", async () => {
  const previous=createSeed(); previous.tasks=[];
  const pending=createSeed(); pending.tasks=[];
  const task={title:"A",assignee:"Ambos",due:"2026-12-12",status:"Pendente",repeat:"none",priority:"Média",checklist:[],history:[],updatedAt:"2026-12-12",createdAt:"2026-12-12",updatedBy:"Olcino",version:1} as const;
  previous.tasks.push({...task,id:"a",checklist:[],history:[]});
  pending.tasks.push({...task,id:"b",title:"B",checklist:[],history:[]});
  const preserve=vi.fn(async()=>{});
  const result=await readFamilyOnSignIn({pending:true,readLocal:async()=>pending,readRecovery:async()=>previous,preserve,readRemote:async()=>createSeed(),isCurrent:()=>true});
  expect(result?.recovery?.tasks.map(item=>item.id)).toEqual(["a","b"]);
  expect(preserve).toHaveBeenCalledWith(expect.objectContaining({tasks:expect.arrayContaining([expect.objectContaining({id:"a"}),expect.objectContaining({id:"b"})])}));
});
