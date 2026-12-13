import { expect, it } from "vitest";
import { emptyPersonal, type Workout } from "./domain";
import { startSession, validatePersonal } from "./logic";
import { completedWorkoutCounts, moveWorkoutGroup, recordTrainingSet, setCombinedWithPrevious, workoutGroups } from "./simpleTrainingLogic";
const exercise={name:"Crossover",muscle:"Peito",sets:3,reps:10,load:0,rest:60,notes:""};
const workout:Workout={id:"a",name:"A",muscle:"Peito",weekdays:[],notes:"",exercises:[{...exercise,id:"cross",combinationId:"pair"},{...exercise,id:"sup",name:"Supino reto",combinationId:"pair"}]};
it("conta apenas fichas concluídas nos sete dias inclusivos e mantém zeros",()=>{
  const dates=["2026-12-06","2026-12-07","2026-12-13","2026-12-14"];
  const sessions=dates.map(date=>{const session=startSession(workout,new Date(`${date}T15:00:00Z`));session.sets.forEach(set=>set.done=true);session.endedAt=`${date}T16:00:00Z`;return session;});
  const partial=startSession(workout,new Date("2026-12-12T15:00:00Z"));partial.endedAt="2026-12-12T16:00:00Z";
  const open=startSession(workout,new Date("2026-12-13T15:00:00Z"));open.sets.forEach(set=>set.done=true);
  expect(completedWorkoutCounts([workout,{...workout,id:"b",name:"B"}], [...sessions,partial,open],"2026-12-13").map(row=>row.count)).toEqual([2,0]);
});
it("mantém seis cargas independentes em três rodadas e descansa só após a dupla",()=>{
  const session=startSession(workout);
  const save=(id:string,index:number,load:number,at:string)=>recordTrainingSet(session,{...session.sets.find(set=>set.exerciseId===id&&set.index===index)!,done:true,load},60,new Date(at));
  save("cross",0,15,"2026-12-13T15:00:00Z");expect(session.restUntil).toBeUndefined();
  save("sup",0,40,"2026-12-13T15:00:30Z");expect(session.restUntil).toBe("2026-12-13T15:01:30.000Z");
  delete session.restUntil;
  save("sup",1,45,"2026-12-13T15:02:00Z");expect(session.restUntil).toBeUndefined();
  save("cross",1,17,"2026-12-13T15:02:30Z");expect(session.restUntil).toBe("2026-12-13T15:03:30.000Z");
  save("cross",1,18,"2026-12-13T15:02:40Z");expect(session.restUntil).toBe("2026-12-13T15:03:30.000Z");
  expect(session.sets).toHaveLength(6);
  expect(session.sets.filter(set=>set.index===0).map(set=>set.load)).toEqual([15,40]);
  expect(session.sets.filter(set=>set.index===2).every(set=>!set.done)).toBe(true);
});
it("agrupa os nomes sem confundir id individual com id de combinado e preserva backups",()=>{
  const sheet={...workout,exercises:[...workout.exercises,{...exercise,id:"pair",name:"Abdominal"}]};
  expect(workoutGroups(sheet).map(group=>group.exercises.map(item=>item.name))).toEqual([["Crossover","Supino reto"],["Abdominal"]]);
  const data=emptyPersonal("owner");data.workouts.push(sheet);data.sessions.push(startSession(sheet));
  expect(validatePersonal(data,"owner").sessions[0].workout.exercises[0].combinationId).toBe("pair");
  expect(()=>validatePersonal({...data,workouts:[{...sheet,exercises:[{...exercise,id:"bad",combinationId:42}]}]},"owner")).toThrow();
  expect(()=>validatePersonal({...data,workouts:[{...sheet,exercises:[{...exercise,id:"bad",combinationId:" "}]}]},"owner")).toThrow();
});
it("não trava a última rodada de fichas antigas com quantidades diferentes",()=>{
  const session=startSession({...workout,exercises:[workout.exercises[0],{...workout.exercises[1],sets:2}]});
  const last=session.sets.find(set=>set.exerciseId==="cross"&&set.index===2)!;
  recordTrainingSet(session,{...last,done:true,load:20},60,new Date("2026-12-13T15:00:00Z"));
  expect(session.restUntil).toBe("2026-12-13T15:01:00.000Z");
});
it("editor combina grupos adjacentes sem perder o segundo exercício da dupla seguinte",()=>{
  const exercises=[{...exercise,id:"a",combinationId:"one"},{...exercise,id:"b",combinationId:"one"},{...exercise,id:"c",combinationId:"two",sets:4,reps:12},{...exercise,id:"d",combinationId:"two",sets:4,reps:15}];
  const combined=setCombinedWithPrevious(exercises,2,true,()=>"new");
  expect(combined.map(item=>item.combinationId)).toEqual(["one","one","one","one"]);
  expect(combined.map(item=>item.sets)).toEqual([3,3,3,3]);
  expect(combined.map(item=>item.reps)).toEqual([10,10,12,15]);
  expect(exercises[2].combinationId).toBe("two");
});
it("desfazer uma ligação mantém a ligação dos exercícios seguintes",()=>{
  const exercises=[{...exercise,id:"a",combinationId:"one"},{...exercise,id:"b",combinationId:"one"},{...exercise,id:"c",combinationId:"one"}];
  const split=setCombinedWithPrevious(exercises,1,false,()=>"new");
  expect(workoutGroups({...workout,exercises:split}).map(group=>group.exercises.map(item=>item.id))).toEqual([["a"],["b","c"]]);
  const pairSplit=setCombinedWithPrevious(workout.exercises,1,false);
  expect(workoutGroups({...workout,exercises:pairSplit})).toHaveLength(2);
});
it("reordena exercícios para combinar sem trocar identidades ou separar duplas",()=>{
  const source=[...workout.exercises,{...exercise,id:"extra",name:"Outro",load:25}];
  const moved=moveWorkoutGroup(source,2,-1);
  expect(moved.map(item=>item.id)).toEqual(["extra","cross","sup"]);
  expect(moved[0].load).toBe(25);
  expect(source.map(item=>item.id)).toEqual(["cross","sup","extra"]);
  expect(moveWorkoutGroup(moved,1,-1).map(item=>item.id)).toEqual(["cross","sup","extra"]);
});
