import { cn } from '@/lib/utils';

interface TimerDisplayProps {
  milliseconds: number;
  label: string;
  variant?: 'default' | 'break' | 'remaining';
  showProgress?: boolean;
  progress?: number;
}

function formatTime(ms: number): { hours: string; minutes: string; seconds: string } {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: hours.toString().padStart(2, '0'),
    minutes: minutes.toString().padStart(2, '0'),
    seconds: seconds.toString().padStart(2, '0'),
  };
}

export function TimerDisplay({ milliseconds, label, variant = 'default', showProgress, progress = 0 }: TimerDisplayProps) {
  const time = formatTime(milliseconds);

  return (
    <div className="text-center">
      <p className={cn(
        "text-sm font-medium mb-2 uppercase tracking-wider",
        variant === 'break' && "text-break",
        variant === 'remaining' && "text-success",
        variant === 'default' && "text-muted-foreground"
      )}>
        {label}
      </p>
      <div className={cn(
        "timer-display",
        variant === 'break' && "text-break",
        variant === 'remaining' && "text-success",
        variant === 'default' && "text-foreground"
      )}>
        <span>{time.hours}</span>
        <span className="opacity-50 mx-1">:</span>
        <span>{time.minutes}</span>
        <span className="opacity-50 mx-1">:</span>
        <span>{time.seconds}</span>
      </div>
      {showProgress && (
        <div className="mt-4 h-2 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary to-success transition-all duration-1000 ease-linear rounded-full"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      )}
    </div>
  );
}
