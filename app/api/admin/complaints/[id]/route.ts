import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { getAuthUserFromRequest } from '@/lib/auth';
import { notifyComplaintStatusChange } from '@/lib/email';
import { Role, Status, Priority } from '@/lib/types';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session || session.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, priority, note } = body;

    const currentComplaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        resident: {
          select: { email: true, name: true },
        },
      },
    });

    if (!currentComplaint) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 });
    }

    const isStatusChanging = status && status !== currentComplaint.status;
    const isPriorityChanging = priority && priority !== currentComplaint.priority;

    if (!isStatusChanging && !isPriorityChanging && !note) {
      return NextResponse.json({ message: 'No changes provided', complaint: currentComplaint });
    }

    // Execute updates in a transaction
    const updatedComplaint = await prisma.$transaction(async (tx) => {
      const updateData: Prisma.ComplaintUpdateInput = {};

      if (isPriorityChanging && Object.values(Priority).includes(priority)) {
        updateData.priority = priority;
      }

      if (isStatusChanging && Object.values(Status).includes(status)) {
        updateData.status = status;
        if (status === Status.RESOLVED) {
          updateData.resolvedAt = new Date();
        } else if (currentComplaint.status === Status.RESOLVED) {
          updateData.resolvedAt = null;
        }
      }

      const updated = await tx.complaint.update({
        where: { id },
        data: updateData,
        include: {
          resident: {
            select: { id: true, name: true, email: true },
          },
          history: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      // If status changed or note was added, record history entry
      if (isStatusChanging || note) {
        await tx.complaintHistory.create({
          data: {
            complaintId: id,
            oldStatus: currentComplaint.status,
            newStatus: (status as Status) || currentComplaint.status,
            note: note ? note.trim() : null,
            changedBy: `Admin (${session.name})`,
          },
        });
      }

      return updated;
    });

    // Send email notification to resident asynchronously on status change
    if (isStatusChanging && currentComplaint.resident?.email) {
      notifyComplaintStatusChange(
        currentComplaint.resident.email,
        id,
        status,
        note
      ).catch((err) => console.error('Background email failed:', err));
    }

    return NextResponse.json({ complaint: updatedComplaint });
  } catch (error) {
    console.error('Error updating complaint:', error);
    return NextResponse.json({ error: 'Failed to update complaint' }, { status: 500 });
  }
}
