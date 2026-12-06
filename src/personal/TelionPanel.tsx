import type { Workout } from "./domain";
import { WORKOUTS, TELION_SOURCE, type WorkoutId } from "./telionCatalog";
import { telionWorkout } from "./telionAdapter";
import { usePersonal } from "./PersonalProvider";
export function TelionPanel({ onPreview }: { onPreview: (workout: Workout) => void }) {
 const { data } = usePersonal();
 return <details className="panel"><summary>Modelos opcionais do Télion</summary>
 <p>Fonte: {TELION_SOURCE}. As observações descrevem a rotina do amigo. Revise exercícios, descanso e dias no editor antes de salvar. Dias ficam vazios e cargas ficam em zero.</p>
 <p className="muted">Coach por IA/API, Oura e análise de vídeo não estão conectados. Este catálogo não faz avaliação personalizada.</p>
 {(Object.keys(WORKOUTS) as WorkoutId[]).map(id => <article key={id}><h4>{id} · {WORKOUTS[id].name}</h4><p>{WORKOUTS[id].subtitle}</p><p>{WORKOUTS[id].note}</p><ul>{WORKOUTS[id].exercises.map(item=><li key={item.id}>{item.name} · {item.sets} × {item.reps} · {item.equipment}<p>{item.hint}</p></li>)}</ul><button type="button" disabled={data.workouts.some(item=>item.id===`telion:workout:${id}`)} onClick={()=>onPreview(telionWorkout(id))}>{data.workouts.some(item=>item.id===`telion:workout:${id}`) ? "Modelo já adicionado" : "Revisar modelo no editor"}</button></article>)}
 </details>;
}
