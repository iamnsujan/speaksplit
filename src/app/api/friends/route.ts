import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const FriendAddSchema = z.object({
  friendEmail: z.string().email(),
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

    const friends = await prisma.friendship.findMany({
      where: {
        OR: [
          { userId: token.sub, deletedAt: null },
          { friendId: token.sub, deletedAt: null },
        ],
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        friend: { select: { id: true, name: true, email: true } },
      },
    });

    // Normalize response to show friends from perspective of current user
    const friendList = friends.map((f) => {
      const isFriend = f.userId === token.sub;
      return isFriend ? f.friend : f.user;
    });

    return NextResponse.json(friendList);
  } catch (error) {
    console.error("GET /api/friends error:", error);
    return NextResponse.json(
      { error: "Failed to fetch friends" },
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
    const { friendEmail } = FriendAddSchema.parse(body);

    // Find friend by email
    const friend = await prisma.user.findUnique({
      where: { email: friendEmail },
    });

    if (!friend) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (friend.id === token.sub) {
      return NextResponse.json(
        { error: "Cannot add yourself as a friend" },
        { status: 400 }
      );
    }

    // Check if friendship already exists
    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: token.sub, friendId: friend.id, deletedAt: null },
          { userId: friend.id, friendId: token.sub, deletedAt: null },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Friendship already exists" },
        { status: 409 }
      );
    }

    const friendship = await prisma.friendship.create({
      data: {
        userId: token.sub,
        friendId: friend.id,
      },
      include: {
        friend: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json(friendship, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.flatten() },
        { status: 400 }
      );
    }
    console.error("POST /api/friends error:", error);
    return NextResponse.json(
      { error: "Failed to add friend" },
      { status: 500 }
    );
  }
}
