import { format } from 'date-fns';
import { LogIn, Coffee, CoffeeIcon, LogOut, MapPin } from 'lucide-react';
import { AttendanceEvent, AttendanceEventType } from '@/types/attendance';
import { cn } from '@/lib/utils';

interface EventTimelineProps {
  events: AttendanceEvent[];
}

const eventConfig: Record<AttendanceEventType, { icon: typeof LogIn; label: string; color: string }> = {
  'check-in': { icon: LogIn, label: 'Checked In', color: 'text-success bg-success/10' },
  'break-start': { icon: Coffee, label: 'Break Started', color: 'text-break bg-break/10' },
  'break-end': { icon: CoffeeIcon, label: 'Break Ended', color: 'text-primary bg-primary/10' },
  'check-out': { icon: LogOut, label: 'Checked Out', color: 'text-destructive bg-destructive/10' },
};

export function EventTimeline({ events }: EventTimelineProps) {
  if (events.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No events recorded today</p>
        <p className="text-sm mt-1">Check in to start your shift</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {events.map((event, index) => {
        const config = eventConfig[event.type];
        const Icon = config.icon;

        return (
          <div
            key={event.id}
            className="flex gap-4 animate-slide-up"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex flex-col items-center">
              <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', config.color)}>
                <Icon className="w-5 h-5" />
              </div>
              {index < events.length - 1 && (
                <div className="w-0.5 flex-1 bg-border mt-2" />
              )}
            </div>
            <div className="flex-1 pb-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <p className="font-medium">{config.label}</p>
                  <p className="text-sm text-muted-foreground">
                    {format(event.timestamp, 'hh:mm:ss a')}
                  </p>
                  {event.location.address && (
                    <div className="flex items-start gap-1 mt-1 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{event.location.address}</span>
                    </div>
                  )}
                </div>
                <img
                  src={event.selfieUrl}
                  alt={`${config.label} selfie`}
                  className="w-14 h-14 rounded-lg object-cover border-2 border-border"
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
