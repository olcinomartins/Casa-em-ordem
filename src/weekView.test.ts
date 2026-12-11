import { expect, it } from "vitest";
import { weekDates } from "./weekView";
it("seleciona segunda a domingo inclusive ao atravessar ano",()=>{
  expect(weekDates("2027-01-01")).toEqual(["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"]);
  expect(weekDates("2026-12-13")[0]).toBe("2026-12-07");
});
