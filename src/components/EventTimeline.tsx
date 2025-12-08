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
      <div className="text-center py-8 sm:py-12 text-muted-foreground">
        <p className="text-sm sm:text-base">No events recorded today</p>
        <p className="text-xs sm:text-sm mt-1">Check in to start your shift</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {events.map((event, index) => {
        const config = eventConfig[event.type];
        const Icon = config.icon;

        return (
          <div
            key={event.id}
            className="flex gap-2.5 sm:gap-4 animate-slide-up"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex flex-col items-center">
              <div className={cn('w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center', config.color)}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              {index < events.length - 1 && (
                <div className="w-0.5 flex-1 bg-border mt-1.5 sm:mt-2" />
              )}
            </div>
            <div className="flex-1 pb-3 sm:pb-4">
              <div className="flex items-start gap-2 sm:gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm sm:text-base">{config.label}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {format(event.timestamp, 'hh:mm:ss a')}
                  </p>
                  {event.location.address && (
                    <div className="flex items-start gap-1 mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-muted-foreground">
                      <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{event.location.address}</span>
                    </div>
                  )}
                </div>
                <img
                  src={event.selfieUrl}
                  alt={`${config.label} selfie`}
                  className="w-10 h-10 sm:w-14 sm:h-14 rounded-md sm:rounded-lg object-cover border-2 border-border flex-shrink-0"
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
