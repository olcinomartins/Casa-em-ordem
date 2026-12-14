import type { Exercise, PersonalData, Workout } from './domain';
import { sheetLetter } from './workoutLabels';

const marker = '[divisao-pessoal-v2]';
const previousMarker = '[divisao-pessoal-v1]';
const ex = (id:string,name:string,muscle:string,extra:Partial<Exercise>={}): Exercise => ({id:`personal-${id}`,name,muscle,sets:3,reps:10,load:0,rest:60,notes:'',...extra});
const pair = (id:string,a:Exercise,b:Exercise): Exercise[] => [a,b].map(e=>({...e,combinationId:`personal-pair-${id}`}));
const timed = (id:string,name:string,muscle:string,seconds:number) => ex(id,name,muscle,{reps:0,plannedReps:`${seconds} s`});
const sheet = (letter:string,title:string,exercises:Exercise[]): Workout => ({id:`personal-split-${letter.toLowerCase()}`,name:`${letter} · ${title}`,muscle:[...new Set(exercises.map(e=>e.muscle))].join(', '),weekdays:[],notes:`${marker} Organização baseada nos exercícios informados. Cargas a registrar; séries, repetições e descanso editáveis.`,exercises});

export const personalWorkoutSplit: Workout[] = [
  sheet('A','Peito + abdômen infra',[
    ...pair('a1',ex('supino-reto','Supino reto','Peito'),ex('pernas-alternadas','Elevação alternada de pernas','Abdômen · infra',{notes:'Direita sobe e desce + esquerda sobe e desce = 1 repetição, conforme sua contagem.'})),
    ex('supino-inclinado','Supino inclinado','Peito'),
    ...pair('a2',ex('crossover','Crossover reto','Peito'),ex('joelhos-sentado','Abdominal sentado: estender e recolher pernas','Abdômen · infra',{notes:'Alternativa que você descreveu: elevação de joelhos pendurado na barra. Use uma versão por vez.'})),
  ]),
  sheet('B','Costas + cardio',[
    ex('barra-aberta','Barra fixa: pegada aberta','Costas',{notes:'A barra com pegada neutra pode substituir esta, sem precisar fazer as duas no mesmo dia.'}),
    ex('remada-alta','Remada articulada alta na máquina','Costas',{notes:'Movimento descrito: puxar de cima em direção ao tronco. Confirmar o nome na sua academia.'}),
    ex('remada-baixa','Remada baixa: pegada pronada','Costas',{notes:'Barra reta, palmas para baixo; conferir a pegada que você descreveu.'}),
    ex('voador-inverso','Voador invertido','Ombros · deltoide posterior'),
    ex('cardio','Cardio à escolha','Cardio',{sets:1,reps:0,rest:0,plannedReps:'900 s',notes:'15 minutos como duração inicial editável no app. Escolha a modalidade e duração conforme seu treino; sem carga a preencher.'}),
  ]),
  sheet('C','Braços + abdômen supra',[
    ...pair('c1',ex('rosca-21','Rosca 21 na barra','Bíceps',{reps:21,plannedReps:'21 (7 + 7 + 7)'}),ex('triceps-corda','Tríceps corda','Tríceps')),
    ...pair('c2',ex('rosca-martelo','Rosca martelo com halteres','Bíceps',{notes:'Alternativas descritas: martelo na barra W ou rosca alternada girando de martelo para supinada. Escolha uma versão por vez.'}),ex('triceps-coice','Tríceps coice','Tríceps',{notes:'Alternativa descrita: tríceps testa. Use uma versão por vez.'})),
    ex('abdominal-maquina','Abdominal na máquina: braços e pernas','Abdômen · global',{notes:'Máquina que você chama de supra. O movimento precisa ser confirmado; a classificação infra/supra indica ênfase, não isolamento de partes do abdômen.'}),
  ]),
  sheet('D','Pernas + abdômen total',[
    ...pair('d1',ex('adutora','Cadeira adutora','Pernas · adutores'),ex('abdutora','Cadeira abdutora','Quadril · abdutores')),
    ex('extensora','Cadeira extensora: sustentações','Pernas · quadríceps',{reps:3,plannedReps:'3 repetições (10 segundos cada)',notes:'Registro do protocolo informado: cada série contém 3 sustentações de 10 segundos; são 3 séries. As sustentações não são o descanso. Confirmar amplitude, assistência e carga com o profissional que acompanha seu treino.'}),
    ex('flexora','Cadeira flexora','Pernas · posteriores'),
    ex('leg-press','Leg press horizontal','Pernas · quadríceps e glúteos',{notes:'Alternativa que você já utiliza: leg press 45°. Escolher apenas uma versão conforme sua orientação individual.'}),
    ...pair('d2',timed('prancha-lateral-direita','Prancha lateral direita','Abdômen · estabilização',20),timed('prancha-lateral-esquerda','Prancha lateral esquerda','Abdômen · estabilização',20)),
  ]),
];

const legacyE = (workout: Workout) => workout.id==='personal-split-e'||workout.id==='telion:workout:E'||/^(?:treino\s+)?E(?:\s*[·:–—-]|\s*$)/i.test(workout.name.trim());
const legacySheets = (data: Pick<PersonalData,'workouts'>) => data.workouts.filter(w=>!w.archived).filter((w,index)=>legacyE(w)||sheetLetter(w,index)==='E');
const hasCurrentSheets = (data: Pick<PersonalData,'workouts'>) => personalWorkoutSplit.every(template=>data.workouts.some(w=>!w.archived&&w.notes.includes(marker)&&w.name.startsWith(template.name[0]+' ·')));
export function needsPersonalSplitRepair(data: Pick<PersonalData,'workouts'>) {
  return hasCurrentSheets(data)&&legacySheets(data).length>0;
}
export function hasPersonalWorkoutSplit(data: Pick<PersonalData,'workouts'>) {
  return hasCurrentSheets(data)&&!needsPersonalSplitRepair(data);
}
export function archiveLegacySplitE(data: PersonalData) {
  for(const workout of legacySheets(data)) workout.archived=true;
}

/** Explicitly apply to A–D, retaining sheet IDs, matching exercise IDs/loads, and all session snapshots. */
export function applyPersonalWorkoutSplit(data: PersonalData) {
  const oldCardioSheets=data.workouts.filter(w=>(w.notes.includes(previousMarker)||w.notes.includes(marker))&&(w.id==='personal-split-e'||/^E\s*·/.test(w.name))&&w.exercises.every(e=>e.muscle==='Cardio'));
  const oldCardio=oldCardioSheets.flatMap(w=>w.exercises).find(e=>e.id==='personal-cardio');
  for (const template of personalWorkoutSplit) {
    const letter=template.name[0];
    const demoId=({A:'chest',B:'back',C:'arms',D:'legs'} as Record<string,string>)[letter];
    const index=data.workouts.findIndex(w=>w.id===template.id || !w.archived && (new RegExp(`^(?:treino\\s+)?${letter}\\s*[·:–—-]`,'i').test(w.name) || !!demoId&&w.id===`simple-demo-${demoId}`));
    const current=index>=0?data.workouts[index]:undefined;
    if(current?.notes.includes(marker)) continue;
    if(current?.notes.includes(previousMarker)&&letter!=='B'){ current.notes=current.notes.replace(previousMarker,marker); continue; }
    const next=structuredClone(template);
    if(current){
      next.id=current.id;
      next.exercises=next.exercises.map(exercise=>{
        const old=(exercise.id==='personal-cardio'?oldCardio:undefined)??current.exercises.find(item=>item.name.trim().toLocaleLowerCase('pt-BR')===exercise.name.trim().toLocaleLowerCase('pt-BR'));
        if(old && (current.notes.includes(previousMarker)||exercise.id==='personal-cardio')){
          const moved={...old,muscle:exercise.muscle};
          delete moved.combinationId;
          return moved;
        }
        return old?{...exercise,id:old.id,load:old.load}:exercise;
      });
    }
    if(index>=0)data.workouts[index]=next;else data.workouts.push(next);
  }
  archiveLegacySplitE(data);
}
