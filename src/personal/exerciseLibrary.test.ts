import { describe, expect, it } from 'vitest';
import type { Exercise, Session, Workout } from './domain';
import { copyLibraryExercise, exerciseLibrary } from './exerciseLibraryLogic';

const exercise: Exercise = {id:'supino',name:'Supino',muscle:'Peito',sets:3,reps:10,load:20,rest:60,notes:'',combinationId:'pair'};
const workout: Workout = {id:'a',name:'A',muscle:'',weekdays:[],notes:'',exercises:[exercise]};
describe('exercise library',()=>{
  it('deduplicates by identity and prefers saved prescriptions over snapshots without mutating history',()=>{
    const old = {...exercise,muscle:'Antigo',load:5};
    const sessions = [{startedAt:'2026-12-01T12:00:00Z',workout:{...workout,exercises:[old]}}] as Session[];
    const result = exerciseLibrary([workout,{...workout,id:'b'}],sessions);
    expect(result).toHaveLength(1);
    expect(result[0].muscle).toBe('Peito');
    expect(old.load).toBe(5);
  });
  it('retains historical exercises and copies prescriptions without a foreign combination link',()=>{
    const sessions = [{startedAt:'2026-12-01T12:00:00Z',workout}] as Session[];
    expect(exerciseLibrary([],sessions)).toHaveLength(1);
    const copy=copyLibraryExercise(exercise);
    expect(copy.id).toBe(exercise.id);
    expect(copy.combinationId).toBeUndefined();
    copy.load=30;
    expect(exercise.load).toBe(20);
    expect(exercise.combinationId).toBe('pair');
  });
});
