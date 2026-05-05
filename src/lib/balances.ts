import { prisma } from "./prisma";
import Decimal from "decimal.js";

export interface Balance {
  userId: string;
  name: string;
  net: Decimal; // positive => owed to user, negative => user owes
}

export async function calculateGroupBalances(groupId: string): Promise<Balance[]> {
  const group = await prisma.group.findUnique({
    where: { id: groupId, deletedAt: null },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
      expenses: {
        where: { deletedAt: null },
        include: {
          splits: true,
        },
      },
    },
  });

  if (!group) return [];

  const balances = new Map<string, Balance>();

  for (const member of group.members) {
    balances.set(member.userId, {
      userId: member.userId,
      name: member.user.name ?? "Unknown",
      net: new Decimal(0),
    });
  }

  for (const expense of group.expenses) {
    const amount = new Decimal(expense.amount.toString());

    const payer = balances.get(expense.paidBy);
    if (payer) payer.net = payer.net.plus(amount);

    for (const split of expense.splits) {
      const participant = balances.get(split.userId);
      if (participant) {
        participant.net = participant.net.minus(
          new Decimal(split.amountOwed.toString())
        );
      }
    }
  }

  const payments = await prisma.paymentTransaction.findMany({
    where: { groupId, deletedAt: null },
  });

  for (const payment of payments) {
    const amount = new Decimal(payment.amount.toString());

    // Initiator paid recipient => initiator should be credited (less owes), recipient debited
    const initiator = balances.get(payment.initiatedBy);
    const recipient = balances.get(payment.recipientId);

    if (initiator) initiator.net = initiator.net.plus(amount);
    if (recipient) recipient.net = recipient.net.minus(amount);
  }

  return Array.from(balances.values());
}
