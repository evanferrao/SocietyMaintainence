import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const notices = await prisma.notice.findMany({
      include: {
        author: {
          select: { name: true, email: true },
        },
      },
      orderBy: [
        { isImportant: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return NextResponse.json({ notices });
  } catch (error) {
    console.error('Error fetching notices:', error);
    return NextResponse.json({ error: 'Failed to fetch notices' }, { status: 500 });
  }
}
