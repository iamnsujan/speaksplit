'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ExpenseFormProps {
  groupId: string;
  members: Array<{ userId: string; user: { id: string; name: string | null } }>;
  onSuccess?: () => void;
}

interface SplitState {
  [userId: string]: {
    splitType: 'EQUAL' | 'PERCENTAGE' | 'EXACT';
    amount?: number;
  };
}

export function ExpenseForm({ groupId, members, onSuccess }: ExpenseFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [amount, setAmount] = useState('');
  const [paidByUserId, setPaidByUserId] = useState(members[0]?.userId || '');
  const [splits, setSplits] = useState<SplitState>(
    members.reduce((acc, m) => {
      acc[m.userId] = { splitType: 'EQUAL' };
      return acc;
    }, {} as SplitState)
  );

  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const formData = new FormData(e.currentTarget);
    const description = formData.get('description') as string;

    try {
      const selectedSplits = Object.entries(splits)
        .filter(([_, split]) => formData.get(`split-${_}`) === 'on')
        .map(([userId, split]) => ({
          userId,
          splitType: split.splitType,
          amount: split.amount,
        }));

      if (selectedSplits.length === 0) {
        throw new Error('Please select at least one person to split with');
      }

      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId,
          description,
          amount: parseFloat(amount),
          paidByUserId,
          splits: selectedSplits,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to create expense');
      }

      onSuccess?.();
      e.currentTarget.reset();
      setAmount('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <Input
          type="text"
          name="description"
          placeholder="Dinner"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Amount
        </label>
        <Input
          type="number"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Paid by
        </label>
        <select
          value={paidByUserId}
          onChange={(e) => setPaidByUserId(e.target.value)}
          disabled={isLoading}
          className="w-full px-3 py-2 border border-gray-300 rounded-md"
        >
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.user.name || 'Unknown'}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Split between
        </label>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {members.map((m) => (
            <label key={m.userId} className="flex items-center gap-2">
              <input
                type="checkbox"
                name={`split-${m.userId}`}
                defaultChecked={true}
                disabled={isLoading}
              />
              <span className="text-sm text-gray-700">{m.user.name || 'Unknown'}</span>
            </label>
          ))}
        </div>
      </div>

      <Button type="submit" disabled={isLoading} className="w-full">
        {isLoading ? 'Adding Expense...' : 'Add Expense'}
      </Button>
    </form>
  );
}
