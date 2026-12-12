import type { CareRoutine, Period, PersonalData } from './domain';

const shortTitles: Record<string, string> = {
  'Praticar voz e comunicação': 'Voz e comunicação',
  'Cuidar do cabelo e da pele': 'Cabelo e pele',
  'Orar e ler a Bíblia': 'Oração e Bíblia',
  'Cuidar de uma amizade': 'Amizades',
  'Ler e aprender': 'Leitura',
};
/** Presentation only; saved names and custom routines remain unchanged. */
export const routineTitle = (name: string) => Object.prototype.hasOwnProperty.call(shortTitles, name) ? shortTitles[name] : name;

const examples: { key: string; name: string; category: string; period: Period; instructions: string }[] = [
  { key: 'voice', name: 'Praticar voz e comunicação', category: 'Voz e comunicação', period: 'morning', instructions: 'Ler um trecho em voz alta e praticar uma fala clara, sem forçar a voz.' },
  { key: 'care', name: 'Cuidar do cabelo e da pele', category: 'Rosto e pele', period: 'morning', instructions: 'Seguir os cuidados habituais de cabelo e pele.' },
  { key: 'faith', name: 'Orar e ler a Bíblia', category: 'Oração e Bíblia', period: 'morning', instructions: 'Separar um momento de oração e leitura bíblica.' },
  { key: 'friends', name: 'Cuidar de uma amizade', category: 'Amizade e serviço', period: 'day', instructions: 'Lembrar de um amigo ou novo irmão e escolher um gesto de cuidado.' },
  { key: 'reading', name: 'Ler e aprender', category: 'Leitura e desenvolvimento', period: 'night', instructions: 'Ler um pouco do livro atual e guardar uma ideia para aplicar.' },
];

export function routineExamples(start: string): CareRoutine[] {
  return examples.map(example => ({ id: `simple-routine-v1-${example.key}`, revisions: [{
    name: example.name, category: example.category, period: example.period,
    instructions: example.instructions, purpose: '', dose: '', times: [], frequency: 'daily',
    weekdays: [], intervalDays: 1, start, end: '', status: 'active',
    notes: 'Exemplo editável. Ajuste a frequência e o horário ao seu dia.', effective: start,
  }] }));
}

/** Stable identities make repeated installation safe, including after local edits. */
export function addRoutineExamples(draft: PersonalData, start: string) {
  for (const example of routineExamples(start)) {
    if (draft.routines.some(routine => routine.id === example.id)) continue;
    draft.routines.push(example);
    const category = example.revisions[0].category;
    if (!draft.categories.includes(category)) draft.categories.push(category);
  }
}
