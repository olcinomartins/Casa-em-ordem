import { describe, expect, it } from 'vitest';
import { emptyPersonal } from './domain';
import { addRoutineExamples } from './routineExamples';
import { careOccurrences, validatePersonal } from './logic';

describe('exemplos de rotinas simples', () => {
  it('instala cinco frentes sem horários obrigatórios e respeita o início', () => {
    const data = emptyPersonal('test');
    addRoutineExamples(data, '2026-12-12');
    expect(careOccurrences(data.routines, '2026-12-11')).toHaveLength(0);
    expect(careOccurrences(data.routines, '2026-12-12')).toHaveLength(5);
    expect(data.routines.every(item => item.revisions[0].times.length === 0)).toBe(true);
    expect(validatePersonal(data, 'test')).toEqual(data);
  });
  it('repetir instalação mantém edições, arquivos e registros existentes', () => {
    const data = emptyPersonal('test');
    addRoutineExamples(data, '2026-12-12');
    data.routines[0].revisions[0].name = 'Minha prática';
    data.routines[1].archivedFrom = '2026-12-13';
    addRoutineExamples(data, '2026-12-14');
    expect(data.routines).toHaveLength(5);
    expect(data.routines[0].revisions[0].name).toBe('Minha prática');
    expect(data.routines[1].archivedFrom).toBe('2026-12-13');
    expect(data.routines[0].revisions[0].start).toBe('2026-12-12');
  });
});
