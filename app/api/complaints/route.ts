import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isOverdue } from '@/lib/overdue';
import { Role, Status, Priority } from '@/lib/types';

export async function GET(request: Request) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    // Build where clause
    const where: Prisma.ComplaintWhereInput = {};

    if (session.role === Role.RESIDENT) {
      where.residentId = session.userId;
    }

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (status && status !== 'ALL' && Object.values(Status).includes(status as Status)) {
      where.status = status as Status;
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) {
        where.createdAt.gte = new Date(dateFrom);
      }
      if (dateTo) {
        // Include until end of that day
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = toDate;
      }
    }

    const rawComplaints = await prisma.complaint.findMany({
      where,
      include: {
        resident: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: { history: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Map overdue status
    const complaints = rawComplaints.map((c) => ({
      ...c,
      isOverdue: isOverdue(c),
    }));

    // If admin is viewing, sort overdue complaints to the top as required by #6
    if (session.role === Role.ADMIN) {
      complaints.sort((a, b) => {
        if (a.isOverdue && !b.isOverdue) return -1;
        if (!a.isOverdue && b.isOverdue) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    return NextResponse.json({ complaints });
  } catch (error) {
    console.error('Error fetching complaints:', error);
    return NextResponse.json({ error: 'Failed to fetch complaints' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { category, description, photoUrl } = await request.json();

    if (!category || !description) {
      return NextResponse.json({ error: 'Category and description are required' }, { status: 400 });
    }

    // Create complaint and initial history record in a transaction
    const complaint = await prisma.$transaction(async (tx) => {
      const newComplaint = await tx.complaint.create({
        data: {
          residentId: session.userId,
          category: category.trim(),
          description: description.trim(),
          photoUrl: photoUrl || null,
          status: Status.OPEN,
          priority: Priority.LOW,
        },
      });

      await tx.complaintHistory.create({
        data: {
          complaintId: newComplaint.id,
          oldStatus: Status.OPEN,
          newStatus: Status.OPEN,
          note: 'Complaint registered',
          changedBy: `${session.name} (Resident)`,
        },
      });

      return newComplaint;
    });

    return NextResponse.json({ complaint }, { status: 201 });
  } catch (error) {
    console.error('Error creating complaint:', error);
    return NextResponse.json({ error: 'Failed to submit complaint' }, { status: 500 });
  }
}
