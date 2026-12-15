import { describe, expect, it } from 'vitest';
import type { Exercise, Workout } from './domain';
import { configureField, fieldValue, isConfigured } from './exerciseConfiguration';
import { startSession } from './logic';
const exercise: Exercise = {id:'new',name:'Novo',muscle:'Abdômen',sets:1,reps:0,load:0,rest:0,notes:'',unconfigured:['sets','reps','load','rest']};
describe('unconfigured exercises',()=>{
  it('shows no invented values and blocks a session until all fields are supplied',()=>{
    const workout: Workout={id:'a',name:'A',muscle:'',notes:'',weekdays:[],exercises:[exercise]};
    expect(fieldValue(exercise,'sets')).toBe('');
    expect(fieldValue(exercise,'load')).toBe('');
    expect(()=>startSession(workout)).toThrow('Configure');
    let next=exercise;
    for(const [key,value] of [['sets','3'],['reps','12'],['load','0'],['rest','60']] as const) next=configureField(next,key,value);
    expect(isConfigured(next)).toBe(true);
    expect(fieldValue(next,'load')).toBe(0);
    expect(startSession({...workout,exercises:[next]}).sets).toHaveLength(3);
    expect(exercise.unconfigured).toHaveLength(4);
    expect(isConfigured(configureField(next,'reps',''))).toBe(false);
  });
});
