'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';

interface Group {
  id: string;
  name: string;
  description?: string;
  members: Array<{ userId: string; user: { name: string | null } }>;
}

interface GroupsListProps {
  onLoadingChange?: (loading: boolean) => void;
}

export function GroupsList({ onLoadingChange }: GroupsListProps) {
  const { data: session } = useSession();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchGroups() {
      try {
        const response = await fetch('/api/groups');
        if (!response.ok) throw new Error('Failed to fetch groups');
        setGroups(await response.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setIsLoading(false);
        onLoadingChange?.(false);
      }
    }

    if (session) {
      onLoadingChange?.(true);
      fetchGroups();
    }
  }, [session, onLoadingChange]);

  if (isLoading) {
    return <div className="text-center py-8 text-gray-500">Loading groups...</div>;
  }

  if (error) {
    return <div className="text-red-600 p-3 bg-red-50 rounded-md">{error}</div>;
  }

  if (groups.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">No groups yet</p>
        <Link href="/groups/new">
          <Button>Create Your First Group</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <Link
          key={group.id}
          href={`/groups/${group.id}`}
          className="block p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
        >
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-semibold text-gray-900">{group.name}</h3>
              {group.description && (
                <p className="text-sm text-gray-600 mt-1">{group.description}</p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                {group.members.length} member{group.members.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="text-sm text-gray-500">→</div>
          </div>
        </Link>
      ))}
      
      <Link href="/groups/new">
        <Button variant="outline" className="w-full mt-6">
          Create New Group
        </Button>
      </Link>
    </div>
  );
}
