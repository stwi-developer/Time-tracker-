import { AttendanceStatus } from '@/types/attendance';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: AttendanceStatus;
}

const statusConfig = {
  idle: {
    label: 'Not Checked In',
    className: 'status-badge-idle',
    dotClass: 'bg-muted-foreground',
  },
  working: {
    label: 'Working',
    className: 'status-badge-working',
    dotClass: 'bg-success',
  },
  'on-break': {
    label: 'On Break',
    className: 'status-badge-break',
    dotClass: 'bg-break',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <div className={cn('status-badge', config.className)}>
      <span className={cn('pulse-dot', config.dotClass)} />
      {config.label}
    </div>
  );
}
