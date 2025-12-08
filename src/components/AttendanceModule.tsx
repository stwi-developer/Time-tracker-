import { useState } from 'react';
import { format } from 'date-fns';
import { LogIn, Coffee, LogOut, MapPin, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CameraCapture } from './CameraCapture';
import { TimerDisplay } from './TimerDisplay';
import { StatusBadge } from './StatusBadge';
import { EventTimeline } from './EventTimeline';
import { useAttendance } from '@/hooks/useAttendance';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useToast } from '@/hooks/use-toast';
import { AttendanceEventType } from '@/types/attendance';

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

  const canStartBreak = attendance.status === 'working' && 
    !attendance.events.some(e => e.type === 'break-start');
  const canEndBreak = attendance.status === 'on-break';
  const hasCheckedIn = attendance.events.some(e => e.type === 'check-in');
  const hasCheckedOut = attendance.events.some(e => e.type === 'check-out');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-card border-b">
        <div className="container max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Attendance</h1>
              <p className="text-sm text-muted-foreground">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
            </div>
            <StatusBadge status={attendance.status} />
          </div>
        </div>
      </header>

      <main className="container max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Timer Card */}
        {attendance.status !== 'idle' && (
          <Card className="p-6 animate-slide-up">
            <TimerDisplay
              milliseconds={attendance.elapsedTime}
              label="Time Worked"
              showProgress
              progress={attendance.progress}
            />
            
            <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t">
              <TimerDisplay
                milliseconds={attendance.remainingTime}
                label="Time Remaining"
                variant="remaining"
              />
              {attendance.status === 'on-break' ? (
                <TimerDisplay
                  milliseconds={attendance.breakElapsed}
                  label="Break Time"
                  variant="break"
                />
              ) : (
                <TimerDisplay
                  milliseconds={attendance.totalBreakTime}
                  label="Total Break"
                  variant="default"
                />
              )}
            </div>
          </Card>
        )}

        {/* Action Buttons */}
        <Card className="p-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <h2 className="font-semibold mb-4">Actions</h2>
          
          {pendingLocation ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Getting your location...
            </div>
          ) : (
            <div className="grid gap-3">
              {attendance.status === 'idle' && !hasCheckedOut && (
                <Button
                  variant="checkin"
                  size="xl"
                  className="w-full"
                  onClick={() => handleActionStart('check-in')}
                >
                  <LogIn className="w-5 h-5 mr-2" />
                  Check In
                </Button>
              )}

              {canStartBreak && (
                <Button
                  variant="break"
                  size="xl"
                  className="w-full"
                  onClick={() => handleActionStart('break-start')}
                >
                  <Coffee className="w-5 h-5 mr-2" />
                  Start Break
                </Button>
              )}

              {canEndBreak && (
                <Button
                  variant="success"
                  size="xl"
                  className="w-full"
                  onClick={() => handleActionStart('break-end')}
                >
                  <Coffee className="w-5 h-5 mr-2" />
                  End Break
                </Button>
              )}

              {attendance.status === 'working' && hasCheckedIn && (
                <Button
                  variant="checkout"
                  size="xl"
                  className="w-full"
                  onClick={() => handleActionStart('check-out')}
                >
                  <LogOut className="w-5 h-5 mr-2" />
                  Check Out
                </Button>
              )}

              {hasCheckedOut && (
                <div className="text-center py-6">
                  <p className="text-muted-foreground mb-4">Shift completed for today!</p>
                  <Button variant="outline" onClick={attendance.resetDay}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reset for New Day
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Current Location */}
          {geolocation.location && attendance.status !== 'idle' && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="line-clamp-2">
                  {geolocation.location.address || 
                    `${geolocation.location.latitude.toFixed(4)}, ${geolocation.location.longitude.toFixed(4)}`}
                </span>
              </div>
            </div>
          )}
        </Card>

        {/* Timeline */}
        <Card className="p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <h2 className="font-semibold mb-4">Today's Activity</h2>
          <EventTimeline events={attendance.events} />
        </Card>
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
