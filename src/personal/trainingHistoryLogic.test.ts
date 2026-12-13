import { expect,it } from "vitest";
import { emptyPersonal } from "./domain";
import { startSession,validatePersonal,civilDate } from "./logic";
import { workoutExamples } from "./workoutExamples";
import { completedWorkoutCounts } from "./simpleTrainingLogic";
import { removeTrainingHistory,replaceTrainingHistory } from "./trainingHistoryLogic";
const setup=()=>{const data=emptyPersonal("test");data.workouts.push(structuredClone(workoutExamples[0]));const session=startSession(data.workouts[0],new Date("2026-12-10T15:00:00Z"));session.endedAt="2026-12-10T16:00:00Z";session.sets.forEach(set=>set.done=true);data.sessions.push(session);return {data,original:structuredClone(session)};};
it("ajusta resultados e data sem alterar a ficha e mantém duração e horário civil",()=>{
 const {data,original}=setup();const edited=structuredClone(original);edited.date="2026-12-09";edited.notes="Corrigido";edited.sets[0].load=35;edited.sets[0].reps=8;edited.sets[1].done=false;
 replaceTrainingHistory(data,original,edited);
 expect(data.sessions[0].sets[0].load).toBe(35);expect(data.sessions[0].sets[0].reps).toBe(8);
 expect(data.sessions[0].startedAt).toBe("2026-12-09T15:00:00.000Z");expect(civilDate(new Date(data.sessions[0].startedAt))).toBe("2026-12-09");
 expect(data.workouts[0]).toEqual(workoutExamples[0]);expect(data.sessions[0].workout).toEqual(original.workout);
 expect(completedWorkoutCounts(data.workouts,data.sessions,"2026-12-13")[0].count).toBe(0);
 expect(()=>validatePersonal(data,"test")).not.toThrow();
});
it("apaga só a sessão escolhida e atualiza a contagem sem apagar fichas",()=>{
 const {data,original}=setup();data.sessions.push({...structuredClone(original),id:"other"});
 removeTrainingHistory(data,original);
 expect(data.sessions.map(item=>item.id)).toEqual(["other"]);expect(data.workouts).toHaveLength(1);
 expect(completedWorkoutCounts(data.workouts,data.sessions,"2026-12-13")[0].count).toBe(1);
});
it("recusa salvar/apagar sobre uma edição concorrente ou resultado inválido",()=>{
 const {data,original}=setup();data.sessions[0].notes="Outro aparelho";
 expect(()=>removeTrainingHistory(data,original)).toThrow("mudou");expect(()=>replaceTrainingHistory(data,original,original)).toThrow("mudou");
 const current=structuredClone(data.sessions[0]);const invalid=structuredClone(current);invalid.sets[0].load=-1;
 expect(()=>replaceTrainingHistory(data,current,invalid)).toThrow("cargas");expect(data.sessions[0]).toEqual(current);
});
