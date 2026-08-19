import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { notifyImportantNotice } from '@/lib/email';
import { Role } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session || session.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { title, content, isImportant } = await request.json();

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const notice = await prisma.notice.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        isImportant: Boolean(isImportant),
        authorId: session.userId,
      },
      include: {
        author: {
          select: { name: true, email: true },
        },
      },
    });

    // If marked important, notify residents
    if (notice.isImportant) {
      const residents = await prisma.user.findMany({
        where: { role: Role.RESIDENT },
        select: { email: true },
      });

      const residentEmails = residents.map((r) => r.email).filter(Boolean);
      if (residentEmails.length > 0) {
        notifyImportantNotice(residentEmails, notice.title, notice.content).catch((err) =>
          console.error('Error sending notice emails:', err)
        );
      }
    }

    return NextResponse.json({ notice }, { status: 201 });
  } catch (error) {
    console.error('Error creating notice:', error);
    return NextResponse.json({ error: 'Failed to create notice' }, { status: 500 });
  }
}
