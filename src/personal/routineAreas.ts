import { initialCategories } from "./domain";
export const routineAreas = [
  { id: "communication", title: "Voz e comunicação", description: "Prática e registro do seu desenvolvimento na comunicação.", activities: [{ name: "Praticar voz e comunicação", category: "Voz e comunicação" }] },
  { id: "care", title: "Cabelo e pele", description: "Organize os cuidados e produtos que você já utiliza.", activities: [{ name: "Cuidar do cabelo", category: "Cabelo e couro cabeludo" }, { name: "Cuidar da pele", category: "Rosto e pele" }] },
  { id: "faith", title: "Oração e Bíblia", description: "Reserve espaço para sua vida de oração e leitura bíblica.", activities: [{ name: "Orar", category: "Oração e Bíblia" }, { name: "Ler a Bíblia", category: "Oração e Bíblia" }] },
  { id: "relationships", title: "Amizade e serviço", description: "Transforme em ações sua intenção de fazer a diferença na vida dos amigos e de novos irmãos.", activities: [{ name: "Cuidar de uma amizade", category: "Amizade e serviço" }, { name: "Acolher ou ajudar um novo irmão", category: "Amizade e serviço" }] },
  { id: "development", title: "Leitura e desenvolvimento", description: "Acompanhe leituras, aprendizados e o que deseja colocar em prática.", activities: [{ name: "Ler um livro", category: "Leitura e desenvolvimento" }, { name: "Estudar e colocar um aprendizado em prática", category: "Leitura e desenvolvimento" }] },
];
/** Sugestões também disponíveis em bases anteriores, sem regravar o snapshot. */
export function routineCategories(existing: string[]) { return [...new Set([...existing, ...initialCategories, ...routineAreas.flatMap(area => area.activities.map(activity => activity.category))])]; }
