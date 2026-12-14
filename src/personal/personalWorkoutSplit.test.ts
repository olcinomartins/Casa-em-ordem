import { describe, expect, it } from 'vitest';
import { emptyPersonal } from './domain';
import { startSession, validatePersonal } from './logic';
import { applyPersonalWorkoutSplit, hasPersonalWorkoutSplit, personalWorkoutSplit } from './personalWorkoutSplit';
import { workoutGroups } from './simpleTrainingLogic';

describe('personal split',()=>{
  it('creates a valid optional A–E division with grouped muscles and independent loads in combinations',()=>{
    const data=emptyPersonal('test');
    applyPersonalWorkoutSplit(data);
    expect(hasPersonalWorkoutSplit(data)).toBe(true);
    expect(data.workouts).toHaveLength(5);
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
  it('reuses A–E identities and known loads, preserves history and unrelated/archived sheets, and installs once',()=>{
    const data=emptyPersonal('test');
    const old=structuredClone(personalWorkoutSplit[0]);old.id='original-a';old.exercises[0].id='original-supino';old.exercises[0].load=35;
    data.workouts=[old,{...structuredClone(old),id:'extra',name:'F · Extra'},{...structuredClone(old),id:'archive',name:'A · Antiga',archived:true}];
    data.sessions=[startSession(old)];
    const snapshot=JSON.stringify(data.sessions);
    applyPersonalWorkoutSplit(data);applyPersonalWorkoutSplit(data);
    expect(data.workouts).toHaveLength(7);
    const a=data.workouts.find(w=>w.id==='original-a')!;
    expect(a.exercises[0]).toMatchObject({id:'original-supino',load:35});
    expect(JSON.stringify(data.sessions)).toBe(snapshot);
    expect(data.workouts.find(w=>w.id==='extra')?.name).toBe('F · Extra');
    expect(data.workouts.find(w=>w.id==='archive')?.archived).toBe(true);
  });
});
