import type { Module, ModuleContext, Expense, ExpenseFilters, PaymentMethod } from "../core/types.js";
import { BusinessEvents } from "../core/events.js";

export class ComptabiliteModule implements Module {
  name = "comptabilite";
  version = "1.0.0";

  private ctx!: ModuleContext;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
  }

  async recordExpense(data: Omit<Expense, "id">): Promise<Expense> {
    const created = await this.ctx.db.expenses.create(data);
    this.ctx.events.emit(BusinessEvents.EXPENSE_CREATED, created);
    this.ctx.events.emit("cashflow:expense", created);
    return created;
  }

  async getExpenses(filters?: ExpenseFilters): Promise<Expense[]> {
    return this.ctx.db.expenses.findAll(filters);
  }

  async getExpenseTotalsByCategory(start: Date, end: Date): Promise<Record<string, number>> {
    const expenses = await this.ctx.db.expenses.findAll({ dateFrom: start, dateTo: end });
    const totals: Record<string, number> = {};
    for (const e of expenses) {
      totals[e.category] = (totals[e.category] ?? 0) + e.amount;
    }
    return totals;
  }

  async getCashBalance(): Promise<number> {
    return this.ctx.db.cashFlow.getBalance();
  }

  async getCashFlowBetween(start: Date, end: Date): Promise<{ income: number; expense: number; balance: number }> {
    return this.ctx.db.cashFlow.getBalanceByPeriod(start, end);
  }

  async recordCashFlow(params: {
    type: "income" | "expense";
    amount: number;
    category: string;
    description: string;
    paymentMethod: PaymentMethod;
    referenceId?: string;
    referenceType?: "order" | "expense" | "manual";
    date?: Date;
  }): Promise<void> {
    await this.ctx.db.cashFlow.create({
      type: params.type,
      amount: params.amount,
      category: params.category,
      description: params.description,
      referenceId: params.referenceId,
      referenceType: params.referenceType,
      date: params.date ?? new Date(),
      paymentMethod: params.paymentMethod,
    });
    this.ctx.events.emit(params.type === "income" ? "cashflow:income" : "cashflow:expense", params);
  }

  async getMonthlyReport(month: number, year: number): Promise<{
    month: number;
    year: number;
    revenue: number;
    expenses: number;
    profit: number;
    marginPercent: number;
    cashOnHand: number;
    topExpenseCategory: string | null;
  }> {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);
    const revenue = await this.ctx.db.orders.getMonthlySales(year, month);
    const expenses = await this.ctx.db.expenses.getTotalByPeriod(start, end);
    const profit = revenue - expenses;
    const marginPercent = revenue > 0 ? (profit / revenue) * 100 : 0;
    const cashOnHand = await this.getCashBalance();
    const byCategory = await this.getExpenseTotalsByCategory(start, end);
    const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return { month, year, revenue, expenses, profit, marginPercent, cashOnHand, topExpenseCategory: topCategory };
  }

  async getDailyPrendreCharge(date: Date): Promise<{
    totalCollected: number;
    expenses: number;
    net: number;
  }> {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    const cash = await this.ctx.db.cashFlow.getBalanceByPeriod(start, end);
    return { totalCollected: cash.income, expenses: cash.expense, net: cash.balance };
  }
}