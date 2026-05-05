'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ExpenseForm } from '@/components/ExpenseForm';
import Decimal from 'decimal.js';

interface Expense {
  id: string;
  description: string;
  amount: number;
  createdAt: string;
  paidByUser: { id: string; name: string | null };
  splits: Array<{
    userId: string;
    amountOwed: number;
    user: { id: string; name: string | null };
  }>;
}

interface Group {
  id: string;
  name: string;
  description?: string;
  members: Array<{ userId: string; user: { id: string; name: string | null } }>;
}

interface Balance {
  userId: string;
  name: string;
  owes: number;
}

export default function GroupPage({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [group, setGroup] = useState<Group | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [isLoadingGroup, setIsLoadingGroup] = useState(true);
  const [isLoadingExpenses, setIsLoadingExpenses] = useState(true);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    }
  }, [status, router]);

  useEffect(() => {
    async function fetchGroup() {
      try {
        const response = await fetch('/api/groups');
        if (!response.ok) throw new Error('Failed to fetch groups');
        const groups = await response.json();
        const found = groups.find((g: Group) => g.id === params.id);
        if (!found) {
          setError('Group not found');
          router.push('/dashboard');
          return;
        }
        setGroup(found);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setIsLoadingGroup(false);
      }
    }

    if (session) {
      fetchGroup();
    }
  }, [session, params.id, router]);

  useEffect(() => {
    async function fetchExpenses() {
      try {
        const response = await fetch(`/api/expenses?groupId=${params.id}`);
        if (!response.ok) throw new Error('Failed to fetch expenses');
        const data = await response.json();
        setExpenses(data);
        calculateBalances(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setIsLoadingExpenses(false);
      }
    }

    if (session && group) {
      fetchExpenses();
    }
  }, [session, params.id, group]);

  function calculateBalances(expenseList: Expense[]) {
    if (!group) return;

    const balanceMap = new Map<string, Balance>();

    // Initialize all members with zero balance
    group.members.forEach((member) => {
      balanceMap.set(member.userId, {
        userId: member.userId,
        name: member.user.name || 'Unknown',
        owes: 0,
      });
    });

    // Calculate balances from expenses
    expenseList.forEach((expense) => {
      const paidBy = balanceMap.get(expense.paidByUser.id);
      if (paidBy) {
        paidBy.owes += parseFloat(expense.amount.toString());
      }

      expense.splits.forEach((split) => {
        const splitUser = balanceMap.get(split.userId);
        if (splitUser) {
          splitUser.owes -= parseFloat(split.amountOwed.toString());
        }
      });
    });

    setBalances(Array.from(balanceMap.values()));
  }

  if (status === 'loading' || isLoadingGroup) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 text-red-600 p-4 rounded-lg">
            {error || 'Group not found'}
          </div>
          <Link href="/dashboard" className="block mt-4">
            <Button>← Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="mb-4">
              ← Back
            </Button>
          </Link>
          <h1 className="text-4xl font-bold text-gray-900">{group.name}</h1>
          {group.description && (
            <p className="text-gray-600 mt-2">{group.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Balances */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Balances</h2>
              <div className="space-y-3">
                {balances.map((balance) => (
                  <div
                    key={balance.userId}
                    className={`p-3 rounded-md ${
                      balance.owes > 0
                        ? 'bg-green-50 border border-green-200'
                        : balance.owes < 0
                        ? 'bg-red-50 border border-red-200'
                        : 'bg-gray-50 border border-gray-200'
                    }`}
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {balance.name}
                    </p>
                    <p
                      className={`text-lg font-semibold ${
                        balance.owes > 0
                          ? 'text-green-600'
                          : balance.owes < 0
                          ? 'text-red-600'
                          : 'text-gray-600'
                      }`}
                    >
                      {balance.owes > 0 ? '+' : ''} ${balance.owes.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Members */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Members</h2>
              <div className="space-y-2">
                {group.members.map((member) => (
                  <p key={member.userId} className="text-sm text-gray-700">
                    {member.user.name || 'Unknown'}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Add Expense Form or Button */}
            {!showExpenseForm && (
              <Button
                onClick={() => setShowExpenseForm(true)}
                className="w-full mb-6"
              >
                + Add Expense
              </Button>
            )}

            {showExpenseForm && (
              <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Add Expense
                </h2>
                <ExpenseForm
                  groupId={params.id}
                  members={group.members}
                  onSuccess={() => {
                    setShowExpenseForm(false);
                    // Refresh expenses
                    window.location.reload();
                  }}
                />
              </div>
            )}

            {/* Expenses List */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Expenses
              </h2>

              {isLoadingExpenses ? (
                <p className="text-center text-gray-500">Loading expenses...</p>
              ) : expenses.length === 0 ? (
                <p className="text-gray-500">No expenses yet</p>
              ) : (
                <div className="space-y-3">
                  {expenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {expense.description}
                          </p>
                          <p className="text-sm text-gray-600">
                            Paid by {expense.paidByUser.name || 'Unknown'}
                          </p>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          ${parseFloat(expense.amount.toString()).toFixed(2)}
                        </p>
                      </div>
                      <div className="text-sm text-gray-600">
                        <p>Split between:</p>
                        <ul className="list-disc list-inside mt-1">
                          {expense.splits.map((split) => (
                            <li key={split.userId}>
                              {split.user.name || 'Unknown'}: $
                              {parseFloat(split.amountOwed.toString()).toFixed(2)}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(expense.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
