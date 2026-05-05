"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { GroupsList } from "@/components/GroupsList";
import { useEffect, useState } from "react";

interface Group {
  id: string;
  name: string;
  description?: string;
  members: Array<{ userId: string }>;
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [totalOwes, setTotalOwes] = useState(0);
  const [totalOwedTo, setTotalOwedTo] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  useEffect(() => {
    async function fetchGroupsAndCalcBalances() {
      try {
        const currentUserId = (session?.user as any)?.id as string | undefined;
        if (!currentUserId) return;

        const groupsRes = await fetch("/api/groups");
        if (!groupsRes.ok) throw new Error("Failed to fetch groups");
        const groupsData = await groupsRes.json();

        // Calculate total balances across all groups
        let totalOwes = 0;
        let totalOwedTo = 0;

        for (const group of groupsData) {
          const expensesRes = await fetch(`/api/expenses?groupId=${group.id}`);
          if (!expensesRes.ok) continue;
          
          const expenses = await expensesRes.json();
          
          // Calculate balance for this group
          let groupBalance = 0;
          expenses.forEach((expense: any) => {
            if (expense.paidByUser?.id === currentUserId) {
              groupBalance += parseFloat(expense.amount.toString());
            }
            
            expense.splits.forEach((split: any) => {
              if (split.userId === currentUserId) {
                groupBalance -= parseFloat(split.amountOwed.toString());
              }
            });
          });

          if (groupBalance > 0) {
            totalOwedTo += groupBalance;
          } else if (groupBalance < 0) {
            totalOwes += Math.abs(groupBalance);
          }
        }

        setTotalOwes(totalOwes);
        setTotalOwedTo(totalOwedTo);
      } catch (error) {
        console.error("Error fetching groups:", error);
      }
    }

    if (session) {
      fetchGroupsAndCalcBalances();
    }
  }, [session]);

  if (status === "loading") {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">sPEAKsplit</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{session.user?.email}</span>
              <Button
                variant="outline"
                onClick={() => signOut({ redirect: true })}
              >
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Total You Owe</h3>
            <p className="mt-2 text-3xl font-bold text-red-600">
              ${totalOwes.toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Owed to You</h3>
            <p className="mt-2 text-3xl font-bold text-green-600">
              ${totalOwedTo.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Groups Section */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Your Groups</h2>
            <Link href="/groups/new">
              <Button>+ New Group</Button>
            </Link>
          </div>
          
          <GroupsList />
        </div>

        {/* Quick Action Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-1 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900">Friends</h2>
            <p className="mt-2 text-gray-600">
              Manage your friend list for quick expense splitting
            </p>
            <Link href="/friends">
              <Button variant="outline" className="mt-4 w-full">
                Manage Friends
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Placeholder for Voice FAB - Will be implemented in Step 4 */}
      <div className="fixed bottom-8 right-8 bg-blue-600 text-white rounded-full w-16 h-16 flex items-center justify-center shadow-lg cursor-pointer hover:bg-blue-700 transition">
        <span className="text-2xl">🎤</span>
      </div>
    </div>
  );
}
