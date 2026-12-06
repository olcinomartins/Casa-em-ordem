import { expect, it } from "vitest";
import { routineAreas, routineCategories } from "./routineAreas";
it("oferece as cinco frentes pessoais sem definir horários ou prescrições", () => {
  expect(routineAreas.map(area => area.id)).toEqual(["communication", "care", "faith", "relationships", "development"]);
  expect(routineAreas.flatMap(area => area.activities).some(a => a.name === "Ler a Bíblia")).toBe(true);
  expect(routineAreas.flatMap(area => area.activities).every(a => Object.keys(a).sort().join() === "category,name")).toBe(true);
});
it("mostra novas categorias em bases existentes sem perder as personalizadas", () => {
  const previous = ["Minha categoria", "Medicamentos"];
  const result = routineCategories(previous);
  expect(result).toEqual(expect.arrayContaining(["Minha categoria", "Medicamentos", "Voz e comunicação", "Oração e Bíblia", "Amizade e serviço", "Leitura e desenvolvimento"]));
  expect(new Set(result).size).toBe(result.length);
  expect(previous).toEqual(["Minha categoria", "Medicamentos"]);
});
