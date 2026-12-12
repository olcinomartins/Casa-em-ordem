import { useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { SimpleDatePicker } from './SimpleDatePicker';
import { usePersonal } from './PersonalProvider';
import { addDays, careOccurrences, civilDate, planForDate, reviseCare } from './logic';
import { periods, type CareOccurrence, type CarePlan, type CareRoutine, type Period } from './domain';
import { addRoutineExamples, routineExamples, routineTitle } from './routineExamples';
import './simple-care.css';

const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const blank = (start: string): CarePlan => ({ name: '', category: 'Corpo', purpose: '', instructions: '', dose: '', period: 'morning', times: [], frequency: 'daily', weekdays: [], intervalDays: 1, start, end: '', status: 'active', notes: '' });

export function SimpleCarePage({ date, onDateChange }: { date: string; onDateChange: (date: string) => void }) {
  const { data, update, saving } = usePersonal();
  const today = civilDate();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editor, setEditor] = useState<{ id?: string; plan: CarePlan }>();
  const occurrences = careOccurrences(data.routines, date);
  const done = occurrences.filter(item => data.entries.some(entry => entry.id === item.key && entry.status === 'done')).length;
  const skipped = occurrences.filter(item => data.entries.some(entry => entry.id === item.key && entry.status === 'skipped')).length;
  const missingExamples = routineExamples(today).some(example => !data.routines.some(item => item.id === example.id));
  async function mutate(fn: Parameters<typeof update>[0], success = '') {
    setError(''); setMessage('');
    try { await update(fn); setMessage(success); return true; }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível salvar.'); return false; }
  }
  function record(occurrence: CareOccurrence, status?: 'done' | 'skipped') {
    void mutate(draft => {
      const previous = draft.entries.find(entry => entry.id === occurrence.key);
      draft.entries = draft.entries.filter(entry => entry.id !== occurrence.key);
      if (status) draft.entries.push({ id: occurrence.key, routineId: occurrence.routineId, date: occurrence.date, time: occurrence.time, name: previous?.name ?? occurrence.plan.name, status,
        performedAt: status === 'done' && date === today ? new Date().toISOString() : '',
        notes: previous?.notes ?? (date !== today && status === 'done' ? 'Conclusão informada manualmente, sem horário efetivo.' : ''),
      });
    });
  }
  function edit(routine?: CareRoutine) {
    const effective = routine ? addDays(today, 1) : today;
    const plan = routine ? planForDate(routine, effective) ?? routine.revisions[routine.revisions.length - 1] : blank(today);
    setEditor({ id: routine?.id, plan: { ...plan, times: [...plan.times], weekdays: [...plan.weekdays] } });
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!editor) return;
    const value = { ...editor.plan, name: editor.plan.name.trim() };
    if (!value.name) { setError('Dê um nome à rotina.'); return; }
    if (value.frequency === 'weekdays' && !value.weekdays.length) { setError('Escolha pelo menos um dia.'); return; }
    if (await mutate(draft => {
      if (editor.id) {
        const index = draft.routines.findIndex(item => item.id === editor.id);
        if (index < 0) throw new Error('Esta rotina não está mais disponível.');
        draft.routines[index] = reviseCare(draft.routines[index], value, addDays(today, 1));
      } else draft.routines.push({ id: crypto.randomUUID(), revisions: [{ ...value, effective: today }] });
      if (!draft.categories.includes(value.category)) draft.categories.push(value.category);
    }, editor.id ? 'Rotina ajustada a partir de amanhã. Os registros anteriores foram preservados.' : 'Rotina adicionada.')) setEditor(undefined);
  }
  function field<K extends keyof CarePlan>(key: K, value: CarePlan[K]) {
    setEditor(current => current && { ...current, plan: { ...current.plan, [key]: value } });
  }
  return <div className="personal-page simple-care">
    <header className="telion-page-heading"><p className="telion-eyebrow">Um cuidado de cada vez</p><h1>Rotinas</h1><p>Veja o que tem para fazer e marque como foi.</p></header>
    <SimpleDatePicker date={date} onDateChange={onDateChange} />
    <section className="panel">
      <div className="personal-heading"><div><h2>Minha checklist</h2><p className="muted">{done} feitas · {skipped} não feitas · {occurrences.length - done - skipped} pendentes</p></div><button onClick={() => edit()}>+ Nova rotina</button></div>
      {date > today && <p className="muted">Este é o plano de um dia futuro. Os registros ficam disponíveis no dia.</p>}
      {!occurrences.length && <p className="muted">Sem rotinas para este dia. Adicione uma rotina ou use os exemplos abaixo.</p>}
      {Object.entries(periods).map(([period, label]) => {
        const items = occurrences.filter(item => item.plan.period === period);
        return items.length > 0 && <section key={period}><h3>{label}</h3><div className="simple-care-items">{items.map(item => {
          const entry = data.entries.find(value => value.id === item.key);
          return <article className="simple-care-row" key={item.key}>
            <div><strong>{routineTitle(item.plan.name)}</strong><small>{item.time && `${item.time} · `}{entry ? entry.status === 'done' ? 'Feito' : 'Não fiz' : 'Pendente'}</small>
              {item.plan.instructions && <details><summary>Detalhes</summary><p>{item.plan.instructions}</p></details>}
            </div>
            <div className="compact-status-actions"><button className="compact-icon" disabled={saving || date > today} aria-pressed={entry?.status === 'done'} title={entry?.status === 'done' ? 'Desfazer' : 'Feito'} onClick={() => record(item, entry?.status === 'done' ? undefined : 'done')} aria-label={`${entry?.status === 'done' ? 'Desfazer feito' : 'Feito'}: ${item.plan.name}`}><Check size={18} aria-hidden="true" /></button><button className="compact-icon" disabled={saving || date > today} aria-pressed={entry?.status === 'skipped'} title={entry?.status === 'skipped' ? 'Desfazer' : 'Não fiz'} onClick={() => record(item, entry?.status === 'skipped' ? undefined : 'skipped')} aria-label={`${entry?.status === 'skipped' ? 'Desfazer não fiz' : 'Não fiz'}: ${item.plan.name}`}><X size={18} aria-hidden="true" /></button></div>
          </article>;
        })}</div></section>;
      })}
    </section>
    {missingExamples && <section className="panel simple-care-examples"><h2>Começar com as suas rotinas</h2><p>Cinco exemplos: voz e comunicação, cabelo e pele, oração e Bíblia, amizades e leitura. Começam hoje, sem horário fixo. Você pode ajustar tudo.</p><button className="primary" disabled={saving} onClick={() => void mutate(draft => addRoutineExamples(draft, today), 'Exemplos adicionados. Ajuste a frequência quando quiser.')}>Usar exemplos de rotina</button></section>}
    {error && <p role="alert" className="personal-error">{error}</p>}{message && <p role="status" className="panel">{message}</p>}
    {editor && <section className="panel"><h2>{editor.id ? 'Ajustar rotina' : 'Nova rotina'}</h2><form className="personal-form" onSubmit={save}>
      <label>O que você quer fazer?<input autoFocus required value={editor.plan.name} onChange={event => field('name', event.target.value)} /></label>
      <label>Período<select value={editor.plan.period} onChange={event => field('period', event.target.value as Period)}>{Object.entries(periods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Horário (opcional)<input type="time" value={editor.plan.times[0] ?? ''} onChange={event => field('times', event.target.value ? [event.target.value] : [])} /></label>
      {editor.plan.times.length > 1 && <p className="muted">Esta rotina tem vários horários, que serão mantidos. Alterar o campo acima substitui todos por um horário. Para ajustar cada um, use as opções avançadas.</p>}
      <label>Quando repetir<select value={editor.plan.frequency} onChange={event => field('frequency', event.target.value as CarePlan['frequency'])}><option value="daily">Todos os dias</option><option value="weekdays">Escolher dias</option>{!['daily', 'weekdays'].includes(editor.plan.frequency) && <option value={editor.plan.frequency}>Manter frequência atual</option>}</select></label>
      {editor.plan.frequency === 'weekdays' && <fieldset><legend>Dias da semana</legend><div className="actions">{days.map((label, index) => <label key={label}><input type="checkbox" checked={editor.plan.weekdays.includes(index)} onChange={event => field('weekdays', event.target.checked ? [...editor.plan.weekdays, index] : editor.plan.weekdays.filter(day => day !== index))} />{label}</label>)}</div></fieldset>}
      <div className="actions"><button className="primary" disabled={saving}>Salvar rotina</button><button type="button" onClick={() => setEditor(undefined)}>Cancelar</button></div>
      {editor.id && <p className="muted">Ajustes valem a partir de amanhã.</p>}
    </form></section>}
    <details className="panel"><summary>Ajustar minhas rotinas</summary>{data.routines.filter(item => !item.archivedFrom || item.archivedFrom > today).map(item => { const plan = planForDate(item, addDays(today, 1)) ?? item.revisions[item.revisions.length - 1]; return <div className="simple-care-row" key={item.id}><span>{plan.name}{plan.status !== 'active' ? ' · pausada/concluída' : ''}</span><button disabled={saving} onClick={() => edit(item)}>Ajustar</button></div>; })}<p className="muted">Histórico, pausas e detalhes completos estão nas opções avançadas.</p></details>
  </div>;
}
