import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isOverdue } from '@/lib/overdue';
import { Role } from '@/lib/types';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        resident: {
          select: { id: true, name: true, email: true },
        },
        history: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!complaint) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 });
    }

    // Role check: Resident can only view their own complaint
    if (session.role === Role.RESIDENT && complaint.residentId !== session.userId) {
      return NextResponse.json({ error: 'Forbidden: You cannot access this complaint' }, { status: 403 });
    }

    return NextResponse.json({
      complaint: {
        ...complaint,
        isOverdue: isOverdue(complaint),
      },
    });
  } catch (error) {
    console.error('Error fetching complaint details:', error);
    return NextResponse.json({ error: 'Failed to fetch complaint' }, { status: 500 });
  }
}
