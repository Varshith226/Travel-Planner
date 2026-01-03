"use server";

import { auth } from "@/auth";
import { prisma } from "../prisma";

interface CreateExpenseParams {
  title: string;
  description?: string;
  amount: number;
  currency: string;
  amountInHomeCurrency: number;
  tag: string;
  location?: string;
  transactionDate: string;
}

export async function saveExpense(params: CreateExpenseParams) {
  const session = await auth();
  if (!session) throw new Error("Not authenticated");

  const expense = await prisma.expense.create({
    data: {
      userId: session.user!.id!,
      title: params.title,
      description: params.description,
      amount: params.amount,
      currency: params.currency,
      amountInHomeCurrency: params.amountInHomeCurrency,
      tag: params.tag,
      location: params.location,
      transactionDate: new Date(params.transactionDate),
    },
  });

  return expense;
}

export async function getExpenses() {
  const session = await auth();
  if (!session) throw new Error("Not authenticated");

  const expenses = await prisma.expense.findMany({
    where: { userId: session.user!.id! },
    orderBy: { transactionDate: "desc" },
  });

  return expenses;
}

export async function setHomeCurrency(currency: string) {
  const session = await auth();
  if (!session) throw new Error("Not authenticated");

  const user = await prisma.user.update({
    where: { id: session.user!.id! },
    data: { homeCurrency: currency },
  });

  return user;
}

export async function getHomeCurrency() {
  const session = await auth();
  if (!session) throw new Error("Not authenticated");

  const user = await prisma.user.findUnique({
    where: { id: session.user!.id! },
    select: { homeCurrency: true },
  });

  return user?.homeCurrency || "USD";
}
