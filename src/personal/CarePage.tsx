import { useEffect, useState, type FormEvent } from 'react';
import { WeekStrip } from '../WeekStrip';
import { usePersonal } from './PersonalProvider';
import { routineAreas, routineCategories } from './routineAreas';
import { addDays, careOccurrences, civilDate, planForDate, reviseCare } from './logic';
import { periods, type Attachment, type CareEntry, type CareOccurrence, type CarePlan, type CareRoutine, type PersonalData } from './domain';

const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const blankPlan = (): CarePlan => ({ name: '', category: '', purpose: '', instructions: '', dose: '', period: 'morning', times: [], frequency: 'daily', weekdays: [], intervalDays: 1, start: civilDate(), end: '', status: 'active', notes: '' });
const localTime = (instant: string) => instant ? new Date(new Date(instant).getTime() - 3 * 3600000).toISOString().slice(0, 16) : '';
const nowLocal = () => localTime(new Date().toISOString());
const proposedTime = (date: string) => `${date}T${nowLocal().slice(11)}`;
type Save = (fn: (draft: PersonalData) => void) => Promise<void>;

function EntryEditor({ occurrence, entry, save, saving }: { occurrence: CareOccurrence; entry?: CareEntry; save: Save; saving: boolean }) {
  const [status, setStatus] = useState<CareEntry['status']>(entry?.status ?? 'done');
  const [performedAt, setPerformedAt] = useState(entry?.performedAt ? localTime(entry.performedAt) : proposedTime(occurrence.date));
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [error, setError] = useState('');
  useEffect(() => {
    setStatus(entry?.status ?? 'done');
    setPerformedAt(entry?.performedAt ? localTime(entry.performedAt) : proposedTime(occurrence.date));
    setNotes(entry?.notes ?? '');
  }, [occurrence.key, occurrence.date, entry?.status, entry?.performedAt, entry?.notes]);
  async function persist(result: CareEntry['status'], when: string) {
    setError('');
    try {
      const instant = when ? new Date(`${when}:00-03:00`).toISOString() : '';
      if (result === 'done' && !instant) throw new Error('Informe a data e o horário efetivos.');
      await save(draft => {
        const index = draft.entries.findIndex(item => item.id === occurrence.key);
        const value: CareEntry = { id: occurrence.key, routineId: occurrence.routineId, date: occurrence.date, time: occurrence.time, name: draft.entries.find(item => item.id === occurrence.key)?.name ?? occurrence.plan.name, status: result, performedAt: instant, notes };
        if (index < 0) draft.entries.push(value); else draft.entries[index] = value;
      });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o registro.'); }
  }
  function submit(event: FormEvent) { event.preventDefault(); void persist(status, performedAt); }
  return <article className="personal-occurrence"><p><strong>{occurrence.time || 'Sob demanda'} · {entry?.name ?? occurrence.plan.name}</strong> <span role="status">{entry ? entry.status === 'done' ? 'Realizado' : 'Não realizado' : 'Pendente'}</span></p>
    <div className="actions"><button type="button" disabled={saving || entry?.status === 'done'} aria-label={`Marcar ${entry?.name ?? occurrence.plan.name} ${occurrence.time} como realizado`} onClick={() => { void persist('done', proposedTime(occurrence.date)); }}>Realizado</button><button type="button" disabled={saving || entry?.status === 'skipped'} aria-label={`Marcar ${entry?.name ?? occurrence.plan.name} ${occurrence.time} como não realizado`} onClick={() => { void persist('skipped', ''); }}>Não realizado</button></div>
    {error && <p role="alert">{error}</p>}
    <details><summary>Horário, observações e correções</summary>
    <p>{occurrence.plan.dose} {occurrence.plan.instructions}</p>
    <form onSubmit={submit} className="personal-form">
      <label>Resultado<select value={status} onChange={e => setStatus(e.target.value as CareEntry['status'])}><option value="done">Realizado</option><option value="skipped">Não realizado</option></select></label>
      <label>Data e horário efetivos (Fortaleza)<input type="datetime-local" value={performedAt} required={status === 'done'} onChange={e => setPerformedAt(e.target.value)} /></label>
      <label>Observações do registro<textarea value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <button disabled={saving} type="submit">{entry ? 'Salvar correção do registro' : 'Salvar registro'}</button>
    </form>
  </details></article>;
}

export function CarePage({ date: suppliedDate, onDateChange }: { date?: string; onDateChange?: (date: string) => void }) {
  const { data, update, saving }: { data: PersonalData; update: Save; saving: boolean } = usePersonal();
  const [ownDate, setOwnDate] = useState(civilDate());
  const date = suppliedDate ?? ownDate;
  const [tab, setTab] = useState<'day' | 'library' | 'history'>('day');
  const [range, setRange] = useState<'day' | 'week' | 'month'>('day');
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const [plan, setPlan] = useState<CarePlan>(blankPlan);
  const [timesText, setTimesText] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [archive, setArchive] = useState<string>();
  const today = civilDate(); const tomorrow = addDays(today, 1);
  const changeDate = (value: string) => { if (!value) return; setOwnDate(value); onDateChange?.(value); };
  const field = <K extends keyof CarePlan>(key: K, value: CarePlan[K]) => setPlan(current => ({ ...current, [key]: value }));
  async function mutate(fn: (draft: PersonalData) => void, success: string) {
    setError(''); setMessage('');
    try { await update(fn); setMessage(success); return true; }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível salvar.'); return false; }
  }
  function open(routine?: CareRoutine, suggestion?: { name: string; category: string }) {
    const value = routine ? planForDate(routine, tomorrow) ?? routine.revisions[routine.revisions.length - 1] : { ...blankPlan(), category: data.categories[0] ?? '' };
    setPlan({ ...value, ...suggestion }); setTimesText(value.times.join(', ')); setEditing(routine?.id ?? null); setTab('library'); setError('');
    requestAnimationFrame(() => { document.getElementById('personal-routine-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.querySelector<HTMLInputElement>('#personal-routine-editor input')?.focus({ preventScroll: true }); });
  }
  async function savePlan(event: FormEvent) {
    event.preventDefault();
    const times = timesText.split(',').map(item => item.trim()).filter(Boolean);
    if (!plan.name.trim() || !plan.category.trim()) { setError('Informe nome e categoria.'); return; }
    if (plan.end && plan.end < plan.start) { setError('O fim deve ser igual ou posterior ao início.'); return; }
    if (plan.frequency !== 'demand' && (!times.length || times.some(time => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) || new Set(times).size !== times.length)) { setError('Informe horários únicos no formato HH:MM, separados por vírgula.'); return; }
    if (plan.frequency === 'weekdays' && !plan.weekdays.length) { setError('Selecione ao menos um dia da semana.'); return; }
    if (plan.frequency === 'interval' && (!Number.isInteger(plan.intervalDays) || plan.intervalDays < 1)) { setError('Informe um intervalo inteiro de pelo menos um dia.'); return; }
    const value = { ...plan, name: plan.name.trim(), category: plan.category.trim(), times: plan.frequency === 'demand' ? [] : times.sort() };
    const ok = await mutate(draft => {
      if (!draft.categories.includes(value.category)) draft.categories.push(value.category);
      if (editing) { const index = draft.routines.findIndex(item => item.id === editing); if (index < 0) throw new Error('Rotina não encontrada.'); draft.routines[index] = reviseCare(draft.routines[index], value, tomorrow); }
      else draft.routines.push({ id: crypto.randomUUID(), revisions: [{ ...value, effective: value.start }] });
    }, editing ? `Alterações programadas para ${tomorrow}.` : 'Rotina cadastrada.');
    if (ok) setEditing(undefined);
  }
  async function attach(file: File | undefined, key: 'image' | 'document') {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError('Cada anexo pode ter até 2 MB.'); return; }
    if (key === 'image' && !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) { setError('Use imagem JPEG, PNG, WebP ou GIF.'); return; }
    if (key === 'document' && file.type !== 'application/pdf') { setError('Use documento PDF.'); return; }
    try {
      const result = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Falha ao ler o anexo.')); reader.readAsDataURL(file); });
      field(key, { name: file.name, type: file.type, data: result }); setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Falha ao ler anexo.'); }
  }
  let start = date; let end = date;
  if (range === 'week') { const weekday = new Date(`${date}T12:00:00-03:00`).getUTCDay(); start = addDays(date, -(weekday === 0 ? 6 : weekday - 1)); end = addDays(start, 6); }
  if (range === 'month') { start = `${date.slice(0, 7)}-01`; const next = new Date(`${start}T12:00:00-03:00`); next.setUTCMonth(next.getUTCMonth() + 1); end = addDays(next.toISOString().slice(0, 10), -1); }
  const historyDates: string[] = []; for (let day = start; day <= end; day = addDays(day, 1)) historyDates.push(day);
  const occurrences = careOccurrences(data.routines, date);
  const done = occurrences.filter(item => data.entries.some(entry => entry.id === item.key && entry.status === 'done')).length;
  const skipped = occurrences.filter(item => data.entries.some(entry => entry.id === item.key && entry.status === 'skipped')).length;
  const attachment = (value: Attachment | undefined) => value && <a href={value.data} download={value.name}>Baixar {value.name}</a>;
  return <div className="personal-page personal-care">
    <header className="personal-heading telion-page-intro"><div><span className="telion-eyebrow">Cuidado · presença</span><h2>Pequenos cuidados, todos os dias.</h2><p className="muted">Sua rotina organizada por período, com espaço para cada frente da vida.</p></div><button type="button" onClick={() => open()}>Nova rotina</button></header>
    <WeekStrip date={date} onChange={changeDate} today={today} title="Sua semana de cuidados" counts={day => careOccurrences(data.routines, day).length} />
    <nav className="personal-tabs telion-tabs actions" aria-label="Áreas dos cuidados">{([['day', 'Checklist do dia'], ['library', 'Biblioteca de rotinas'], ['history', 'Histórico e correções']] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}</nav>
    {error && <p role="alert" className="personal-error">{error}</p>}{message && <p role="status">{message}</p>}
    {tab === 'day' && <section className="panel"><div className="telion-section-heading"><h3>{date === today ? "O cuidado de hoje começa aqui." : `Cuidados de ${date.split("-").reverse().join("/")}`}</h3><p>{done} de {occurrences.length} realizados · {occurrences.length - done - skipped} pendentes · {skipped} não realizados</p></div>
      {Object.entries(periods).map(([period, label]) => <section key={period} className="personal-period"><h3>{label}</h3>{occurrences.filter(item => item.plan.period === period).map(item => <EntryEditor key={item.key} occurrence={item} entry={data.entries.find(entry => entry.id === item.key)} save={update} saving={saving} />)}{!occurrences.some(item => item.plan.period === period) && <p className="muted">Nenhum cuidado programado.</p>}</section>)}
      <h3>Sob demanda</h3><p className="muted">Registros avulsos ficam fora do total programado.</p>
      {data.routines.filter(routine => { const p = planForDate(routine, date); return p?.frequency === 'demand' && p.status === 'active' && p.start <= date && (!p.end || date <= p.end) && (!routine.archivedFrom || date < routine.archivedFrom); }).map(routine => { const p = planForDate(routine, date)!; return <button disabled={saving} key={routine.id} onClick={() => { void mutate(draft => { draft.entries.push({ id: `demand:${crypto.randomUUID()}`, routineId: routine.id, name: p.name, date, time: '', performedAt: new Date(proposedTime(date) + ':00-03:00').toISOString(), status: 'done', notes: '' }); }, 'Registro sob demanda criado. Você pode corrigir horário e notas no histórico.'); }}>Registrar {p.name}</button>; })}
    </section>}
    {tab === 'library' && <>
    <section className="panel"><div className="telion-section-heading"><h3>Suas cinco frentes</h3><p className="muted">Escolha uma ideia e adapte os horários à sua vida.</p></div>
      <details open className="personal-routine-ideas"><summary>Organizar minhas cinco frentes</summary><p className="muted">Escolha uma sugestão para abrir o cadastro. Nada é agendado até você definir e salvar a rotina.</p><div className="personal-grid">{routineAreas.map(area => <article className="personal-exercise" key={area.id}><h3>{area.title}</h3><p>{area.description}</p><div className="actions">{area.activities.map(activity => <button type="button" key={activity.name} onClick={() => { open(undefined, activity); requestAnimationFrame(() => document.getElementById('personal-routine-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }}>{activity.name}</button>)}</div></article>)}</div></details>
    </section>
    {editing !== undefined && <section className="panel" id="personal-routine-editor"><h2>{editing ? 'Editar rotina' : 'Nova rotina'}</h2>{editing && <p>As mudanças da rotina entram em vigor amanhã, {tomorrow}. Registros anteriores permanecem preservados.</p>}
      <form onSubmit={savePlan} className="personal-form"><div className="grid">
        <label>Nome da atividade, produto ou procedimento<input required value={plan.name} onChange={e => field('name', e.target.value)} /></label>
        <label>Categoria<input required list="personal-care-categories" value={plan.category} onChange={e => field('category', e.target.value)} /><datalist id="personal-care-categories">{routineCategories(data.categories).map(item => <option key={item} value={item} />)}</datalist></label>
        <label>Finalidade<input value={plan.purpose} onChange={e => field('purpose', e.target.value)} /></label><label>Quantidade ou dose (se aplicável)<input value={plan.dose} onChange={e => field('dose', e.target.value)} /></label>
        <label>Instruções<textarea value={plan.instructions} onChange={e => field('instructions', e.target.value)} /></label>
        <label>Período<select value={plan.period} onChange={e => field('period', e.target.value as CarePlan['period'])}>{Object.entries(periods).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Frequência<select value={plan.frequency} onChange={e => field('frequency', e.target.value as CarePlan['frequency'])}><option value="daily">Diariamente</option><option value="weekdays">Dias da semana</option><option value="interval">Intervalo de dias</option><option value="demand">Sob demanda</option></select></label>
        {plan.frequency !== 'demand' && <label>Horários, separados por vírgula (exemplo: 08:00, 20:00)<input placeholder="08:00, 20:00" value={timesText} onChange={e => setTimesText(e.target.value)} /></label>}
        {plan.frequency === 'interval' && <label>A cada quantos dias<input type="number" min="1" step="1" required value={plan.intervalDays} onChange={e => field('intervalDays', Number(e.target.value))} /></label>}
        {plan.frequency === 'weekdays' && <fieldset><legend>Dias da semana</legend>{days.map((day, index) => <label key={day}><input type="checkbox" checked={plan.weekdays.includes(index)} onChange={e => field('weekdays', e.target.checked ? [...plan.weekdays, index] : plan.weekdays.filter(value => value !== index))} />{day}</label>)}</fieldset>}
        <label>Início<input type="date" required value={plan.start} onChange={e => field('start', e.target.value)} /></label><label>Fim (opcional, inclusive)<input type="date" min={plan.start} value={plan.end} onChange={e => field('end', e.target.value)} /></label>
        <label>Status<select value={plan.status} onChange={e => field('status', e.target.value as CarePlan['status'])}><option value="active">Ativo</option><option value="paused">Pausado</option><option value="completed">Concluído</option></select></label>
        <label>Observações da rotina<textarea value={plan.notes} onChange={e => field('notes', e.target.value)} /></label>
        <label>Imagem opcional (até 2 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => { void attach(e.target.files?.[0], 'image'); }} /></label>
        <label>Documento opcional (PDF, até 2 MB)<input type="file" accept="application/pdf" onChange={e => { void attach(e.target.files?.[0], 'document'); }} /></label>
      </div><p className="muted">Anexos ficam no snapshot pessoal, separado das finanças.</p>{(['image', 'document'] as const).map(key => plan[key] && <p key={key}>{attachment(plan[key])} <button type="button" onClick={() => field(key, undefined)}>Remover anexo</button></p>)}
      <div className="actions"><button disabled={saving} type="submit">Salvar rotina</button><button type="button" onClick={() => setEditing(undefined)}>Cancelar</button></div></form>
    </section>}
    <section className="panel"><h2>Rotinas cadastradas</h2><form className="actions" onSubmit={event => { event.preventDefault(); const value = category.trim(); if (value) void mutate(draft => { if (!draft.categories.includes(value)) draft.categories.push(value); }, 'Categoria adicionada.').then(ok => { if (ok) setCategory(''); }); }}><label>Nova categoria<input value={category} onChange={e => setCategory(e.target.value)} /></label><button disabled={saving || !category.trim()}>Adicionar categoria</button></form>
      {!data.routines.length && <p className="empty">Cadastre sua primeira rotina ou escolha uma sugestão nas cinco frentes.</p>}
      {data.routines.map(routine => { const p = planForDate(routine, tomorrow) ?? routine.revisions[routine.revisions.length - 1]; if (!p) return null; return <details className="personal-routine" key={routine.id}><summary>{p.name} · {p.category} · {routine.archivedFrom ? 'Arquivado' : p.status === 'active' ? 'Ativo' : p.status === 'paused' ? 'Pausado' : 'Concluído'}</summary><p>{p.purpose}</p><p>{p.dose} {p.instructions}</p><p>{p.notes}</p>{attachment(p.image)} {attachment(p.document)}
        {!routine.archivedFrom && <><p className="muted">Editar, pausar, retomar, concluir e arquivar alteram a programação a partir de {tomorrow}.</p><div className="actions"><button onClick={() => open(routine)}>Editar</button>{(['active', 'paused', 'completed'] as const).filter(status => status !== p.status).map(status => <button disabled={saving} key={status} onClick={() => { void mutate(draft => { const index = draft.routines.findIndex(item => item.id === routine.id); draft.routines[index] = reviseCare(draft.routines[index], { ...p, status }, tomorrow); }, `Status atualizado a partir de ${tomorrow}.`); }}>{status === 'active' ? 'Retomar' : status === 'paused' ? 'Pausar' : 'Concluir'}</button>)}<button onClick={() => setArchive(routine.id)}>Arquivar</button></div>{archive === routine.id && <div role="group" aria-label="Confirmar arquivamento"><p>Arquivar {p.name} a partir de amanhã? O histórico será preservado.</p><button disabled={saving} onClick={() => { void mutate(draft => { const found = draft.routines.find(item => item.id === routine.id); if (found) found.archivedFrom = tomorrow; }, 'Rotina arquivada a partir de amanhã.').then(ok => { if (ok) setArchive(undefined); }); }}>Confirmar arquivamento</button><button onClick={() => setArchive(undefined)}>Cancelar</button></div>}</>}
      </details>; })}
    </section>
    </>}
    {tab === 'history' && <section className="panel"><h2>Histórico e correções</h2><label>Período consultado<select value={range} onChange={e => setRange(e.target.value as typeof range)}><option value="day">Dia</option><option value="week">Semana (segunda a domingo)</option><option value="month">Mês</option></select></label><p className="muted">{start} a {end}. Corrigir um registro não altera a rotina.</p>
      {historyDates.map(day => { const scheduled = careOccurrences(data.routines, day); const entries = data.entries.filter(entry => entry.date === day); const extra = entries.filter(entry => !scheduled.some(item => item.key === entry.id)); if (!scheduled.length && !extra.length) return null; return <details key={day} open={range === 'day'}><summary>{day} · {entries.filter(entry => entry.status === 'done').length} registros realizados</summary>{scheduled.map(item => <EntryEditor key={item.key} occurrence={item} entry={entries.find(entry => entry.id === item.key)} save={update} saving={saving} />)}{extra.map(entry => { const routine = data.routines.find(item => item.id === entry.routineId); const p = routine && planForDate(routine, day); return <EntryEditor key={entry.id} occurrence={{ key: entry.id, routineId: entry.routineId, date: day, time: entry.time, plan: p ?? { ...blankPlan(), name: entry.name, effective: day } }} entry={entry} save={update} saving={saving} />; })}</details>; })}
      {!historyDates.some(day => careOccurrences(data.routines, day).length || data.entries.some(entry => entry.date === day)) && <p className="empty">Nenhuma programação ou registro neste período.</p>}
    </section>}
  </div>;
}

export default CarePage;
