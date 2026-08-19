import { Status } from '@/lib/types';

export function getOverdueDaysThreshold(): number {
  const days = parseInt(process.env.OVERDUE_DAYS || '3', 10);
  return isNaN(days) ? 3 : days;
}

export function isOverdue(complaint: { status: Status | string; createdAt: Date | string }): boolean {
  if (complaint.status === Status.RESOLVED || complaint.status === 'RESOLVED') {
    return false;
  }

  const thresholdDays = getOverdueDaysThreshold();
  const createdDate = new Date(complaint.createdAt).getTime();
  const ageMs = Date.now() - createdDate;
  const thresholdMs = thresholdDays * 24 * 60 * 60 * 1000;

  return ageMs > thresholdMs;
}
