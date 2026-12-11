import type { Workout } from "./domain";
import { WORKOUTS, TELION_SOURCE, type WorkoutId } from "./telionCatalog";
import { telionWorkout } from "./telionAdapter";
import { usePersonal } from "./PersonalProvider";
export function TelionPanel({ onPreview }: { onPreview: (workout: Workout) => void }) {
 const { data } = usePersonal();
 return <section className="panel"><div className="telion-section-heading"><div><span className="telion-eyebrow">Ponto de partida</span><h3>Biblioteca Télion</h3></div></div>
 <p className="muted">Escolha uma ficha como ponto de partida. Revise os exercícios, o descanso e os dias antes de salvar; as cargas começam em zero.</p><details><summary>Sobre estes modelos</summary><p>Fonte: {TELION_SOURCE}. As observações descrevem a rotina do amigo.</p>
 <p className="muted">Coach por IA/API, Oura e análise de vídeo não estão conectados. Este catálogo não faz avaliação personalizada.</p></details><div className="telion-card-grid personal-grid">
 {(Object.keys(WORKOUTS) as WorkoutId[]).map(id => <article className="personal-exercise" key={id}><h4>{id} · {WORKOUTS[id].name}</h4><p>{WORKOUTS[id].subtitle}</p><p>{WORKOUTS[id].note}</p><details><summary>{WORKOUTS[id].exercises.length} exercícios · ver ficha</summary><ul>{WORKOUTS[id].exercises.map(item=><li key={item.id}>{item.name} · {item.sets} × {item.reps} · {item.equipment}<p>{item.hint}</p></li>)}</ul></details><button type="button" disabled={data.workouts.some(item=>item.id===`telion:workout:${id}`)} onClick={()=>onPreview(telionWorkout(id))}>{data.workouts.some(item=>item.id===`telion:workout:${id}`) ? "Modelo já adicionado" : "Revisar modelo no editor"}</button></article>)}
 </div></section>;
}
