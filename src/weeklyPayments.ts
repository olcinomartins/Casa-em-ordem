import type { FamilyData } from "./domain";
import { paymentOccurrenceKey, paymentOccurrencesForMonth } from "./paymentSchedule";
import { weekDates } from "./weekView";
export function weeklyPendingPayments(data: Pick<FamilyData,"obligations"|"transactions">, date:string):number {
  const days=weekDates(date);
  const months=[...new Set(days.map(day=>day.slice(0,7)))];
  const occurrences=months.flatMap(month=>data.obligations.flatMap(payment=>paymentOccurrencesForMonth(payment,month,data.transactions)));
  return new Set(occurrences.filter(payment=>payment.dueDate>=days[0]&&payment.dueDate<=days[6]&&!["Paga","Confirmada","Dispensada"].includes(payment.status)).map(paymentOccurrenceKey)).size;
}
