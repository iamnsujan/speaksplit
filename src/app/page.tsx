"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { data: session } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session) {
      router.push("/dashboard");
    }
  }, [session, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Navigation */}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900">sPEAKsplit</h1>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Split Expenses with Your Voice
          </h1>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
            sPEAKsplit is a free expense-sharing app where you can split costs using voice commands. Create groups, add expenses, and settle up effortlessly.
          </p>

          <div className="flex gap-4 justify-center mb-16">
            <Link 
              href="/auth/signup"
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
            >
              Get Started
            </Link>
            <Link
              href="/auth/signin"
              className="px-8 py-3 border border-gray-300 hover:bg-gray-50 text-gray-900 font-medium rounded-lg"
            >
              Sign In
            </Link>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mt-16">
            <div className="bg-white rounded-lg shadow p-8">
              <div className="text-4xl mb-4">🎤</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Voice Commands
              </h3>
              <p className="text-gray-600">
                Simply say "I paid $50 for dinner with John and Sarah" and we handle the rest.
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-8">
              <div className="text-4xl mb-4">👥</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Group Management
              </h3>
              <p className="text-gray-600">
                Create groups for trips, roommates, or any shared expenses and manage them easily.
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-8">
              <div className="text-4xl mb-4">💰</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Smart Splitting
              </h3>
              <p className="text-gray-600">
                Split equally, by percentage, or exact amounts. Automatic balance calculations.
              </p>
            </div>
          </div>

          {/* More Features */}
          <div className="mt-16 grid md:grid-cols-2 gap-8">
            <div className="bg-white rounded-lg shadow p-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">📱 Free & Simple</h3>
              <p className="text-gray-600">
                No ads, no premium tiers. sPEAKsplit is completely free. Open source and available for self-hosting.
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">🔐 Secure</h3>
              <p className="text-gray-600">
                Your data is encrypted and safely stored. Sign in with Google, Apple, or email.
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">⏰ Reminders</h3>
              <p className="text-gray-600">
                Set custom or recurring reminders to settle debts. Never forget who owes what.
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 History</h3>
              <p className="text-gray-600">
                Keep track of all expenses, payments, and history. Full audit trail for transparency.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-24 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>&copy; 2026 sPEAKsplit. All rights reserved.</p>
          <p className="mt-2 text-gray-400">Made with voice, for friends</p>
        </div>
      </footer>
    </div>
  );
}
