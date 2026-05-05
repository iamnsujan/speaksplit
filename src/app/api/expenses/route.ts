import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import Decimal from "decimal.js";

const ExpenseCreateSchema = z.object({
  groupId: z.string(),
  description: z.string().min(1, "Description is required"),
  amount: z.number().positive("Amount must be positive"),
  paidByUserId: z.string(),
  splits: z.array(
    z.object({
      userId: z.string(),
      splitType: z.enum(["EQUAL", "PERCENTAGE", "EXACT"]),
      amount: z.number().optional(),
    })
  ),
});

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request });
    
    if (!token || !token.sub) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId");

    const where = groupId
      ? { groupId, deletedAt: null }
      : {
          group: {
            members: {
              some: { userId: token.sub },
            },
          },
          deletedAt: null,
        };

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        splits: {
          include: { user: { select: { id: true, name: true } } },
        },
        paidByUser: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(expenses);
  } catch (error) {
    console.error("GET /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request });
    
    if (!token || !token.sub) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { groupId, description, amount, paidByUserId, splits } = ExpenseCreateSchema.parse(body);

    // Verify user is a member of the group
    const groupMember = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId: token.sub },
      },
    });

    if (!groupMember) {
      return NextResponse.json(
        { error: "You are not a member of this group" },
        { status: 403 }
      );
    }

    // Calculate splits based on type
    const splitData = splits.map((split) => {
      let amountOwed = new Decimal(0);

      if (split.splitType === "EQUAL") {
        amountOwed = new Decimal(amount).dividedBy(splits.length);
      } else if (split.splitType === "PERCENTAGE") {
        amountOwed = new Decimal(amount)
          .mul(split.amount || 0)
          .dividedBy(100);
      } else if (split.splitType === "EXACT") {
        amountOwed = new Decimal(split.amount || 0);
      }

      return {
        userId: split.userId,
        splitType: split.splitType,
        amountOwed,
      };
    });

    const expense = await prisma.expense.create({
      data: {
        groupId,
        description,
        amount: new Decimal(amount),
        paidBy: paidByUserId,
        date: new Date(),
        splits: {
          create: splitData.map(split => ({
            userId: split.userId,
            amountOwed: split.amountOwed,
            splitMethod: split.splitType.toLowerCase(),
          })),
        },
      },
      include: {
        splits: {
          include: { user: { select: { id: true, name: true } } },
        },
        paidByUser: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.flatten() },
        { status: 400 }
      );
    }
    console.error("POST /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 }
    );
  }
}
