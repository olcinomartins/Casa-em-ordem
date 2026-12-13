import { useState } from 'react';
import type { Exercise } from './domain';

export function ExerciseLibrary({ exercises, usedIds = [], onSelect }: { exercises: Exercise[]; usedIds?: string[]; onSelect?: (exercise: Exercise) => void }) {
  const [group, setGroup] = useState('');
  const groupName = (exercise: Exercise) => exercise.muscle.trim() || 'Sem grupo';
  const groups = [...new Set(exercises.map(groupName))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const visible = exercises.filter(exercise=>!group || groupName(exercise)===group);
  return <details className="simple-exercise-library"><summary>Biblioteca por grupo · {exercises.length}</summary>
    <label>Grupo muscular<select aria-label="Grupo muscular" value={group} onChange={event=>setGroup(event.target.value)}><option value="">Todos os grupos</option>{groups.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
    {!exercises.length && <p className="muted">Salve exercícios nas suas fichas para montar sua biblioteca.</p>}
    <div className="simple-library-list">{visible.map(exercise=><div className="simple-library-row" key={exercise.id}><div><strong>{exercise.name}</strong><small>{groupName(exercise)}</small></div>{onSelect && <button type="button" className="compact-icon" disabled={usedIds.includes(exercise.id)} title={usedIds.includes(exercise.id)?'Já está nesta ficha':'Adicionar à ficha'} aria-label={`Adicionar à ficha: ${exercise.name}`} onClick={()=>onSelect(exercise)}>{usedIds.includes(exercise.id)?'✓':'+'}</button>}</div>)}</div>
  </details>;
}
