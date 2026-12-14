import type { Workout } from './domain';

export const sheetLetter = (workout: Pick<Workout,'name'>, index: number) => workout.name.match(/^(?:treino\s+)?([a-z])(?:\s*[·:–—-]\s*|\s*$)/i)?.[1].toUpperCase() ?? String.fromCharCode(65 + index);
