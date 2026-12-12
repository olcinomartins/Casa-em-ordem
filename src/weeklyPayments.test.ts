import { expect,it } from "vitest";
import type { Obligation,Transaction } from "./domain";
import { weeklyPendingPayments } from "./weeklyPayments";
const bill={id:"bill",dueDate:"2026-11-01",recurrence:"monthly",status:"A pagar",planned:100} as Obligation;
it("conta a semana entre meses sem duplicar projeções e exclui pagamentos resolvidos",()=>{
 const data={obligations:[bill,{...bill,id:"paid",dueDate:"2026-12-31",recurrence:"none",status:"Paga"},{...bill,id:"skipped",dueDate:"2027-01-02",recurrence:"none",skippedDates:["2027-01-02"]}] as Obligation[],transactions:[] as Transaction[]};
 expect(weeklyPendingPayments(data,"2026-12-31")).toBe(1);
 expect(data.obligations[0].dueDate).toBe("2026-11-01");
});
it("retira a ocorrência liquidada por transação vinculada",()=>{
 expect(weeklyPendingPayments({obligations:[bill],transactions:[{obligationId:"bill",purchaseDate:"2027-01-01",paymentDate:"2027-01-02",amount:-100} as Transaction]},"2027-01-01")).toBe(0);
});
