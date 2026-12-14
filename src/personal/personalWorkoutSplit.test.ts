import { describe, expect, it } from 'vitest';
import { emptyPersonal } from './domain';
import { startSession, validatePersonal } from './logic';
import { applyPersonalWorkoutSplit, hasPersonalWorkoutSplit, personalWorkoutSplit } from './personalWorkoutSplit';
import { workoutGroups } from './simpleTrainingLogic';

describe('personal split',()=>{
  it('archives the fifth sheet labelled E by position even when its saved name is Peito + Abs',()=>{
    const data=emptyPersonal('test');
    applyPersonalWorkoutSplit(data);
    const extra={...structuredClone(data.workouts[0]),id:'old-chest',name:'Peito + Abs',notes:''};
    data.workouts.push(extra);
    data.sessions=[startSession(extra)];
    const history=JSON.stringify(data.sessions);
    const current=JSON.stringify(data.workouts.slice(0,4));
    expect(hasPersonalWorkoutSplit(data)).toBe(false);
    applyPersonalWorkoutSplit(data);
    expect(extra.archived).toBe(true);
    expect(data.workouts.filter(w=>!w.archived)).toHaveLength(4);
    expect(JSON.stringify(data.sessions)).toBe(history);
    expect(JSON.stringify(data.workouts.slice(0,4))).toBe(current);
  });
  it('repairs an already-applied split with a leftover Telion E, without changing history or A–D',()=>{
    const data=emptyPersonal('test');
    applyPersonalWorkoutSplit(data);
    const e={...structuredClone(data.workouts[0]),id:'telion:workout:E',name:'E · Core · estabilidade lateral',notes:'Modelo Télion'};
    data.workouts.push(e);
    data.sessions=[startSession(e)];
    const history=JSON.stringify(data.sessions);
    const sheets=JSON.stringify(data.workouts.slice(0,4));
    expect(hasPersonalWorkoutSplit(data)).toBe(false);
    applyPersonalWorkoutSplit(data);
    expect(data.workouts.filter(w=>!w.archived)).toHaveLength(4);
    expect(data.workouts.find(w=>w.id===e.id)?.archived).toBe(true);
    expect(JSON.stringify(data.sessions)).toBe(history);
    expect(JSON.stringify(data.workouts.slice(0,4))).toBe(sheets);
    expect(hasPersonalWorkoutSplit(data)).toBe(true);
  });
  it('moves cardio to B, archives the managed E and keeps past sessions and other sheets intact',()=>{
    const data=emptyPersonal('test');
    data.workouts=structuredClone(personalWorkoutSplit).map(w=>({...w,notes:w.notes.replace('v2','v1')}));
    const b=data.workouts[1];
    b.exercises=b.exercises.filter(e=>e.muscle!=='Cardio');
    b.exercises[0].load=25;
    data.workouts[0].exercises[0].reps=12;
    const cardio=structuredClone(personalWorkoutSplit[1].exercises.at(-1)!);
    const e={...structuredClone(b),id:'old-e',name:'E · Cardio',exercises:[cardio]};
    data.workouts.push(e);
    data.sessions=[startSession(e)];
    const history=JSON.stringify(data.sessions);
    applyPersonalWorkoutSplit(data);
    expect(data.workouts.filter(w=>!w.archived)).toHaveLength(4);
    expect(e.archived).toBe(true);
    expect(data.workouts[1].name).toBe('B · Costas + cardio');
    expect(data.workouts[1].exercises.filter(e=>e.muscle==='Cardio')).toHaveLength(1);
    expect(data.workouts[1].exercises.some(e=>e.muscle.startsWith('Abdômen'))).toBe(false);
    expect(data.workouts[1].exercises[0].load).toBe(25);
    expect(data.workouts[0].exercises[0].reps).toBe(12);
    expect(JSON.stringify(data.sessions)).toBe(history);
    expect(hasPersonalWorkoutSplit(data)).toBe(true);
  });
  it('creates a valid optional A–D division with grouped muscles and independent loads in combinations',()=>{
    const data=emptyPersonal('test');
    applyPersonalWorkoutSplit(data);
    expect(hasPersonalWorkoutSplit(data)).toBe(true);
    expect(data.workouts).toHaveLength(4);
    expect(()=>validatePersonal(data,'test')).not.toThrow();
    for(const w of data.workouts){
      expect(w.weekdays).toEqual([]);
      expect(new Set(w.exercises.map(e=>e.id)).size).toBe(w.exercises.length);
      expect(w.exercises.every(e=>e.muscle&&e.load===0)).toBe(true);
      for(const group of workoutGroups(w).filter(g=>g.exercises.length>1)){
        expect(new Set(group.exercises.map(e=>e.sets)).size).toBe(1);
        expect(new Set(group.exercises.map(e=>e.rest)).size).toBe(1);
      }
    }
    const knee=data.workouts[3].exercises.find(e=>e.name.startsWith('Cadeira extensora'))!;
    expect(knee.reps).toBe(3);
    expect(knee.sets).toBe(3);
    expect(startSession(data.workouts[3]).sets.filter(s=>s.exerciseId===knee.id).every(s=>s.seconds===undefined&&s.reps===3)).toBe(true);
  });
  it('reuses A–D identities and known loads, preserves history and unrelated/archived sheets, and installs once',()=>{
    const data=emptyPersonal('test');
    const old=structuredClone(personalWorkoutSplit[0]);old.id='original-a';old.exercises[0].id='original-supino';old.exercises[0].load=35;
    data.workouts=[old,{...structuredClone(old),id:'extra',name:'F · Extra'},{...structuredClone(old),id:'archive',name:'A · Antiga',archived:true}];
    data.sessions=[startSession(old)];
    const snapshot=JSON.stringify(data.sessions);
    applyPersonalWorkoutSplit(data);applyPersonalWorkoutSplit(data);
    expect(data.workouts).toHaveLength(6);
    const a=data.workouts.find(w=>w.id==='original-a')!;
    expect(a.exercises[0]).toMatchObject({id:'original-supino',load:35});
    expect(JSON.stringify(data.sessions)).toBe(snapshot);
    expect(data.workouts.find(w=>w.id==='extra')?.name).toBe('F · Extra');
    expect(data.workouts.find(w=>w.id==='archive')?.archived).toBe(true);
  });
});
