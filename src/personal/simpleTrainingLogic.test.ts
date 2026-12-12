import { describe, expect, it } from 'vitest';
import { emptyPersonal, type Workout } from './domain';
import { startSession, validatePersonal } from './logic';
import { dayTrainingProgress, exerciseHistory, historySets, prescribedSeconds, recordTrainingSet, suggestedWorkout } from './simpleTrainingLogic';
const workout: Workout = { id:'a', name:'A', muscle:'', notes:'', weekdays:[1], exercises:[{ id:'e', name:'Remada', muscle:'', notes:'', sets:2, reps:10, load:20, rest:60 }] };
describe('planejamento livre de treino', () => {
  it('descanso e dia sem plano não geram pendência; ficha escolhida gera acompanhamento', () => {
    expect(dayTrainingProgress({sessions:[],trainingDays:[{date:'2026-12-12',kind:'rest'}]},'2026-12-12')).toEqual({expected:false,complete:false});
    expect(dayTrainingProgress({sessions:[]},'2026-12-12').expected).toBe(false);
    expect(dayTrainingProgress({sessions:[],trainingDays:[{date:'2026-12-12',kind:'workout',workoutId:'a'}]},'2026-12-12').expected).toBe(true);
  });
  it('sessão incompleta permanece registrada sem contar como treino concluído', () => {
    const session=startSession(workout,new Date('2026-12-12T15:00:00Z')); session.endedAt='2026-12-12T16:00:00Z';
    expect(dayTrainingProgress({sessions:[session]},'2026-12-12')).toEqual({expected:true,complete:false});
    session.sets.forEach(set=>{set.done=true;});
    expect(dayTrainingProgress({sessions:[session]},'2026-12-12')).toEqual({expected:true,complete:true});
  });
  it('aceita backups antigos e descanso sem sessão; rejeita datas inválidas, duplicadas e contratos ambíguos', () => {
    const data = emptyPersonal('a');
    expect(validatePersonal(data,'a').trainingDays).toBeUndefined();
    expect(validatePersonal({...data, trainingDays:[{date:'2026-12-12',kind:'rest'}]},'a').sessions).toEqual([]);
    expect(validatePersonal({...data, trainingDays:[{date:'2026-12-13',kind:'workout',workoutId:'a'}]},'a').trainingDays).toHaveLength(1);
    for (const trainingDays of [[{date:'2026-02-30',kind:'rest'}], [{date:'2026-12-12',kind:'rest'},{date:'2026-12-12',kind:'rest'}], [{date:'2026-12-12',kind:'workout'}], [{date:'2026-12-12',kind:'rest',workoutId:'a'}]]) expect(() => validatePersonal({...data,trainingDays},'a')).toThrow();
  });
  it('sugere a próxima ficha apenas após conclusão, ignora dias da semana e não altera os dados', () => {
    const b = {...workout,id:'b',name:'B'};
    const session = startSession(workout,new Date('2026-12-11T15:00:00Z'));
    session.endedAt = '2026-12-11T16:00:00Z';
    expect(suggestedWorkout([workout,b],[session],'2026-12-12')?.id).toBe('a');
    session.sets.forEach(set => {set.done=true;});
    const before = structuredClone(session);
    expect(suggestedWorkout([workout,b],[session],'2026-12-12')?.id).toBe('b');
    expect(suggestedWorkout([workout,b],[session],'2026-12-10')?.id).toBe('a');
    expect(session).toEqual(before);
    expect(suggestedWorkout([],[],'2026-12-12')).toBeUndefined();
  });
  it('preserva carga individual de cada série e procura histórico mesmo com ficha renomeada', () => {
    const session = startSession(workout,new Date('2026-12-11T15:00:00Z'));
    session.sets[0] = {...session.sets[0],done:true,load:25};
    session.sets[1] = {...session.sets[1],done:true,load:30};
    const exercise = {...workout.exercises[0],id:'new',name:' remada '};
    expect(exerciseHistory([session],exercise)).toEqual([session]);
    expect(historySets(session,exercise).map(set => set.load)).toEqual([25,30]);
    expect(exerciseHistory([session],exercise,session.id)).toEqual([]);
    expect(session.workout.exercises[0].load).toBe(20);
  });
});

describe('registro de séries independente da ordem', () => {
  it('registra qualquer exercício durante descanso sem concluir as outras séries', () => {
    const session = startSession({...workout, exercises:[...workout.exercises,{...workout.exercises[0],id:'e2'}]});
    session.restUntil = '2026-12-12T15:10:00Z';
    const original = structuredClone(session.sets);
    recordTrainingSet(session,{...session.sets[3],done:true,load:35},60,new Date('2026-12-12T15:00:00Z'));
    expect(session.sets.slice(0,3)).toEqual(original.slice(0,3));
    expect(session.sets[3].done).toBe(true);
    expect(session.restUntil).toBe('2026-12-12T15:01:00.000Z');
    recordTrainingSet(session,{...session.sets[3],load:37},60,new Date('2026-12-12T15:00:10Z'));
    expect(session.restUntil).toBe('2026-12-12T15:01:00.000Z');
    expect(session.sets[3].load).toBe(37);
  });
  it('preserva segundos de fichas antigas com reps zero e duração no texto', () => {
    expect(prescribedSeconds({...workout.exercises[0],reps:0,plannedReps:'30 s'})).toBe(30);
    expect(prescribedSeconds({...workout.exercises[0],reps:0,plannedReps:'45 s/lado'})).toBe(45);
    expect(prescribedSeconds({...workout.exercises[0],reps:20,plannedReps:undefined})).toBe(20);
  });
});
