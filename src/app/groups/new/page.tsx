'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { CreateGroupForm } from '@/components/CreateGroupForm';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NewGroupPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-md mx-auto pt-12 px-4">
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="mb-4">
              ← Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Create a Group</h1>
          <p className="text-gray-600 mt-2">
            Start a new group to split expenses with friends
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <CreateGroupForm />
        </div>
      </div>
    </div>
  );
}
