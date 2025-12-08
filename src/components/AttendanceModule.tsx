import { useState } from 'react';
import { format } from 'date-fns';
import { LogIn, Coffee, LogOut, MapPin, Loader2, RotateCcw, Clock, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CameraCapture } from './CameraCapture';
import { StatusBadge } from './StatusBadge';
import { EventTimeline } from './EventTimeline';
import { useAttendance } from '@/hooks/useAttendance';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useToast } from '@/hooks/use-toast';
import { AttendanceEventType } from '@/types/attendance';
import { cn } from '@/lib/utils';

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

export function AttendanceModule() {
  const { toast } = useToast();
  const attendance = useAttendance();
  const geolocation = useGeolocation();
  const [activeAction, setActiveAction] = useState<AttendanceEventType | null>(null);
  const [pendingLocation, setPendingLocation] = useState(false);

  const handleActionStart = async (action: AttendanceEventType) => {
    setPendingLocation(true);
    try {
      await geolocation.getLocation();
      setActiveAction(action);
    } catch (error) {
      toast({
        title: 'Location Error',
        description: error instanceof Error ? error.message : 'Failed to get location',
        variant: 'destructive',
      });
    } finally {
      setPendingLocation(false);
    }
  };

  const handleCapture = (imageData: string) => {
    if (!activeAction || !geolocation.location) return;

    attendance.addEvent(activeAction, geolocation.location, imageData);
    setActiveAction(null);

    const messages: Record<AttendanceEventType, string> = {
      'check-in': 'You have successfully checked in. Have a productive day!',
      'break-start': 'Break started. Enjoy your break!',
      'break-end': 'Welcome back! Break time recorded.',
      'check-out': 'You have successfully checked out. See you tomorrow!',
    };

    toast({
      title: 'Success',
      description: messages[activeAction],
    });
  };

  const actionLabels: Record<AttendanceEventType, string> = {
    'check-in': 'Check In',
    'break-start': 'Start Break',
    'break-end': 'End Break',
    'check-out': 'Check Out',
  };

  const time = formatTime(attendance.elapsedTime);
  const breakTime = formatTime(attendance.status === 'on-break' ? attendance.breakElapsed : attendance.totalBreakTime);
  const remainingTime = formatTime(attendance.remainingTime);

  const canStartBreak = attendance.status === 'working' && 
    !attendance.events.some(e => e.type === 'break-start');
  const canEndBreak = attendance.status === 'on-break';
  const hasCheckedIn = attendance.events.some(e => e.type === 'check-in');
  const hasCheckedOut = attendance.events.some(e => e.type === 'check-out');
  const lastSelfie = attendance.events.length > 0 
    ? attendance.events[attendance.events.length - 1].selfieUrl 
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground">
        <div className="container mx-auto px-3 sm:px-4 py-2.5 sm:py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
              <h1 className="text-base sm:text-lg font-semibold">Time Tracker</h1>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm opacity-90">
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">{format(new Date(), 'EEE, dd MMM yyyy')}</span>
              <span className="xs:hidden">{format(new Date(), 'dd MMM')}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 lg:py-8">
        <div className="grid lg:grid-cols-[300px_1fr] xl:grid-cols-[320px_1fr] gap-4 sm:gap-6 lg:gap-8">
          {/* Left Sidebar - Profile Card */}
          <div className="space-y-4 sm:space-y-6">
            {/* Profile & Timer Card */}
            <Card className="overflow-hidden animate-slide-up">
              {/* Profile Header */}
              <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 sm:p-6 text-center border-b border-border/50">
                <div className="relative inline-block">
                  <div className={cn(
                    "w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full border-3 sm:border-4 overflow-hidden mx-auto",
                    attendance.status === 'working' && "border-success",
                    attendance.status === 'on-break' && "border-break",
                    attendance.status === 'idle' && "border-border"
                  )}>
                    {lastSelfie ? (
                      <img src={lastSelfie} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-muted flex items-center justify-center">
                        <span className="text-xl sm:text-2xl lg:text-3xl font-semibold text-muted-foreground">?</span>
                      </div>
                    )}
                  </div>
                  {attendance.status !== 'idle' && (
                    <div className={cn(
                      "absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-xs font-medium",
                      attendance.status === 'working' && "bg-success text-success-foreground",
                      attendance.status === 'on-break' && "bg-break text-break-foreground"
                    )}>
                      {attendance.status === 'working' ? 'In' : 'Break'}
                    </div>
                  )}
                </div>
                
                <div className="mt-3 sm:mt-4">
                  <StatusBadge status={attendance.status} />
                </div>
              </div>

              {/* Timer Display */}
              <div className="p-4 sm:p-6">
                <div className="text-center">
                  <p className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 sm:mb-3">
                    {attendance.status === 'on-break' ? 'Break Time' : 'Time Worked'}
                  </p>
                  <div className="flex items-center justify-center gap-0.5 sm:gap-1 font-mono text-2xl sm:text-3xl lg:text-4xl font-medium tracking-wider">
                    <span className={cn(
                      "px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg",
                      attendance.status === 'on-break' ? "bg-break/10 text-break" : "bg-primary/10 text-primary"
                    )}>
                      {attendance.status === 'on-break' ? breakTime.hours : time.hours}
                    </span>
                    <span className="text-muted-foreground">:</span>
                    <span className={cn(
                      "px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg",
                      attendance.status === 'on-break' ? "bg-break/10 text-break" : "bg-primary/10 text-primary"
                    )}>
                      {attendance.status === 'on-break' ? breakTime.minutes : time.minutes}
                    </span>
                    <span className="text-muted-foreground">:</span>
                    <span className={cn(
                      "px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg",
                      attendance.status === 'on-break' ? "bg-break/10 text-break" : "bg-primary/10 text-primary"
                    )}>
                      {attendance.status === 'on-break' ? breakTime.seconds : time.seconds}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                {attendance.status !== 'idle' && (
                  <div className="mt-4 sm:mt-6">
                    <div className="flex justify-between text-[10px] sm:text-xs text-muted-foreground mb-1.5 sm:mb-2">
                      <span>Progress</span>
                      <span>{Math.round(attendance.progress)}%</span>
                    </div>
                    <div className="h-1.5 sm:h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-primary to-success transition-all duration-1000 ease-linear rounded-full"
                        style={{ width: `${Math.min(100, attendance.progress)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Quick Stats */}
                {attendance.status !== 'idle' && (
                  <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="text-center">
                      <p className="text-[10px] sm:text-xs text-muted-foreground mb-0.5 sm:mb-1">Remaining</p>
                      <p className="font-mono text-sm sm:text-base font-medium text-success">
                        {remainingTime.hours}:{remainingTime.minutes}:{remainingTime.seconds}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] sm:text-xs text-muted-foreground mb-0.5 sm:mb-1">Break Taken</p>
                      <p className="font-mono text-sm sm:text-base font-medium text-break">
                        {breakTime.hours}:{breakTime.minutes}:{breakTime.seconds}
                      </p>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-4 sm:mt-6 space-y-2 sm:space-y-3">
                  {pendingLocation ? (
                    <div className="flex items-center justify-center py-3 sm:py-4 text-muted-foreground text-sm">
                      <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2 animate-spin" />
                      Getting location...
                    </div>
                  ) : (
                    <>
                      {attendance.status === 'idle' && !hasCheckedOut && (
                        <Button
                          variant="checkin"
                          size="lg"
                          className="w-full h-11 sm:h-12 text-sm sm:text-base"
                          onClick={() => handleActionStart('check-in')}
                        >
                          <LogIn className="w-4 h-4 sm:w-5 sm:h-5" />
                          Check In
                        </Button>
                      )}

                      {attendance.status === 'working' && (
                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                          {canStartBreak && (
                            <Button
                              variant="break"
                              size="lg"
                              className="h-10 sm:h-12 text-sm sm:text-base"
                              onClick={() => handleActionStart('break-start')}
                            >
                              <Coffee className="w-4 h-4" />
                              <span className="hidden xs:inline ml-1.5">Break</span>
                            </Button>
                          )}
                          <Button
                            variant="checkout"
                            size="lg"
                            className={cn("h-10 sm:h-12 text-sm sm:text-base", canStartBreak ? "" : "col-span-2")}
                            onClick={() => handleActionStart('check-out')}
                          >
                            <LogOut className="w-4 h-4" />
                            <span className="ml-1.5">Check-out</span>
                          </Button>
                        </div>
                      )}

                      {canEndBreak && (
                        <Button
                          variant="success"
                          size="lg"
                          className="w-full h-11 sm:h-12 text-sm sm:text-base"
                          onClick={() => handleActionStart('break-end')}
                        >
                          <Coffee className="w-4 h-4 sm:w-5 sm:h-5" />
                          End Break
                        </Button>
                      )}

                      {hasCheckedOut && (
                        <div className="text-center py-3 sm:py-4">
                          <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">Shift completed!</p>
                          <Button variant="outline" size="sm" onClick={attendance.resetDay}>
                            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            Reset Day
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </Card>

            {/* Location Card - Hidden on mobile, shown on lg+ */}
            {geolocation.location && attendance.status !== 'idle' && (
              <Card className="hidden lg:block p-3 sm:p-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
                <div className="flex items-start gap-2 sm:gap-3">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-0.5 sm:mb-1">Current Location</p>
                    <p className="text-xs sm:text-sm leading-relaxed line-clamp-3">
                      {geolocation.location.address || 
                        `${geolocation.location.latitude.toFixed(4)}, ${geolocation.location.longitude.toFixed(4)}`}
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Main Content - Activity Timeline */}
          <div className="space-y-4 sm:space-y-6">
            {/* Greeting Card */}
            <Card className="overflow-hidden animate-slide-up" style={{ animationDelay: '150ms' }}>
              <div className="relative p-4 sm:p-6 bg-gradient-to-br from-primary/5 via-transparent to-success/5">
                <div className="absolute top-0 right-0 w-20 h-20 sm:w-32 sm:h-32 bg-gradient-to-bl from-primary/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="relative">
                  <h2 className="text-base sm:text-lg lg:text-xl font-semibold mb-0.5 sm:mb-1">
                    {attendance.status === 'idle' 
                      ? 'Ready to start your day?' 
                      : attendance.status === 'on-break'
                        ? 'Enjoy your break! 🍽️'
                        : 'Have a productive day! 💪'}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {attendance.status === 'idle' 
                      ? 'Check in to begin tracking your work hours'
                      : `Shift started at ${attendance.shiftStartTime ? format(attendance.shiftStartTime, 'hh:mm a') : '--:--'}`}
                  </p>
                </div>
              </div>
            </Card>

            {/* Mobile Location Card */}
            {geolocation.location && attendance.status !== 'idle' && (
              <Card className="lg:hidden p-3 animate-slide-up" style={{ animationDelay: '100ms' }}>
                <div className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">Current Location</p>
                    <p className="text-xs leading-relaxed line-clamp-2">
                      {geolocation.location.address || 
                        `${geolocation.location.latitude.toFixed(4)}, ${geolocation.location.longitude.toFixed(4)}`}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Timeline Card */}
            <Card className="p-4 sm:p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <h3 className="font-semibold text-sm sm:text-base mb-4 sm:mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                Today's Activity
              </h3>
              <EventTimeline events={attendance.events} />
            </Card>
          </div>
        </div>
      </main>

      {/* Camera Capture Modal */}
      {activeAction && (
        <CameraCapture
          onCapture={handleCapture}
          onCancel={() => setActiveAction(null)}
          actionLabel={actionLabels[activeAction]}
        />
      )}
    </div>
  );
}
