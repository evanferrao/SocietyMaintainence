import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isOverdue } from '@/lib/overdue';
import { Role, Status } from '@/lib/types';

export async function GET(request: Request) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session || session.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const [allComplaints, totalResidents, totalNotices] = await Promise.all([
      prisma.complaint.findMany({
        select: {
          id: true,
          status: true,
          category: true,
          priority: true,
          createdAt: true,
          description: true,
          resident: {
            select: { name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({
        where: { role: Role.RESIDENT },
      }),
      prisma.notice.count(),
    ]);

    const totalComplaints = allComplaints.length;
    let openComplaints = 0;
    let inProgressComplaints = 0;
    let resolvedComplaints = 0;
    let overdueComplaints = 0;

    const categoryMap: Record<string, number> = {};
    const statusMap: Record<string, number> = {
      [Status.OPEN]: 0,
      [Status.IN_PROGRESS]: 0,
      [Status.RESOLVED]: 0,
    };

    allComplaints.forEach((c) => {
      // Status counting
      if (c.status === Status.OPEN) openComplaints++;
      else if (c.status === Status.IN_PROGRESS) inProgressComplaints++;
      else if (c.status === Status.RESOLVED) resolvedComplaints++;

      statusMap[c.status] = (statusMap[c.status] || 0) + 1;

      // Overdue counting
      if (isOverdue(c)) {
        overdueComplaints++;
      }

      // Category counting
      categoryMap[c.category] = (categoryMap[c.category] || 0) + 1;
    });

    const complaintsByCategory = Object.entries(categoryMap).map(([category, count]) => ({
      category,
      count,
    }));

    const complaintsByStatus = Object.entries(statusMap).map(([status, count]) => ({
      status,
      count,
    }));

    const recentComplaints = allComplaints.slice(0, 5).map((c) => ({
      ...c,
      isOverdue: isOverdue(c),
    }));

    return NextResponse.json({
      metrics: {
        totalComplaints,
        openComplaints,
        inProgressComplaints,
        resolvedComplaints,
        overdueComplaints,
        totalResidents,
        totalNotices,
      },
      complaintsByCategory,
      complaintsByStatus,
      recentComplaints,
    });
  } catch (error) {
    console.error('Error fetching admin dashboard:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
