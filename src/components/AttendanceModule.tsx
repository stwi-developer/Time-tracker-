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
import { cn, probeFirstReachable } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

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

  // in-app partner-URL dialog state (replaces browser prompt)
  const [showSetUrl, setShowSetUrl] = useState(false);
  const [urlInput, setUrlInput] = useState<string | null>(() => {
    try {
      const envVal = (import.meta.env.VITE_OTHER_APP_URL_OVERRIDE || '').trim();
      return envVal || (typeof window !== 'undefined' ? localStorage.getItem('OTHER_APP_URL_OVERRIDE') : null);
    } catch { return null; }
  });
  const [testing, setTesting] = useState(false);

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
                <div className="relative flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg lg:text-xl font-semibold mb-0.5 sm:mb-1 truncate">
                      {attendance.status === 'idle' 
                        ? 'Ready to start your day?' 
                        : attendance.status === 'on-break'
                          ? 'Enjoy your break! 🍽️'
                          : 'Have a productive day! 💪'}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">
                      {attendance.status === 'idle' 
                        ? 'Check in to begin tracking your work hours'
                        : `Shift started at ${attendance.shiftStartTime ? format(attendance.shiftStartTime, 'hh:mm a') : '--:--'}`}
                    </p>
                  </div>

                  <div className="shrink-0 pt-0.5">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
                      onClick={async () => {
                        // prefer a manual full-URL override stored in localStorage (no .env usage)
                        const OVERRIDE_KEY = 'OTHER_APP_URL_OVERRIDE';
                        const override = typeof window !== 'undefined' ? localStorage.getItem(OVERRIDE_KEY) : null;
                        const host = window.location.hostname;
                        const candidates = [
                          override,
                          `http://${host}:8081`,
                          `http://${host}:5173`,
                          `http://${host}:3000`,
                          'http://127.0.0.1:5173',
                        ].filter(Boolean) as string[];

                        const url = await probeFirstReachable(candidates, 1300, { excludeOrigins: [window.location.origin] });
                        if (url) {
                          try { localStorage.setItem(OVERRIDE_KEY, url); } catch {}
                          window.open(url, '_blank', 'noopener');
                          return;
                        }

                        // open an in-app dialog (non-blocking) instead of browser prompt
                        setUrlInput(override ?? '');
                        setShowSetUrl(true);
                        toast({ title: 'Enter Task Manager URL', description: 'Provide a full URL once and it will be saved for future clicks.', variant: 'default' });
                      }}
                    >
                      Open Task Manager
                    </button>

                    {urlInput ? (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Saved target:
                        <a className="ml-1 text-primary underline" href={urlInput} target="_blank" rel="noreferrer">{urlInput}</a>
                        <button className="ml-3 text-xs text-muted-foreground hover:text-muted-foreground/90" onClick={() => { try { localStorage.removeItem('OTHER_APP_URL_OVERRIDE'); setUrlInput(null); } catch {} }}>Clear</button>
                      </div>
                    ) : null}

                  </div>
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

      {/* Partner URL dialog (replaces browser prompt) */}
      <Dialog open={showSetUrl} onOpenChange={setShowSetUrl}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Task Manager URL</DialogTitle>
            <DialogDescription>Enter the full Task Manager URL (include http:// or https://) and it will be saved for future quick-opens.</DialogDescription>
          </DialogHeader>

          <div className="pt-2">
            <input
              className="w-full rounded-md border px-3 py-2"
              placeholder="https://example.com or http://localhost:8081"
              value={urlInput ?? ''}
              onChange={e => setUrlInput(e.target.value)}
            />

            <div className="mt-3 text-sm text-muted-foreground/90">
              <div className="mb-2 font-medium">Quick candidates (click to open)</div>
              {(() => {
                const host = window.location.hostname;
                const candidates = [
                  urlInput,
                  `http://${host}:5173`,
                  `http://${host}:5174`,
                  `http://${host}:8081`,
                  `http://${host}:3000`,
                  'http://127.0.0.1:5173',
                  'http://127.0.0.1:5174',
                ].filter(Boolean) as string[];

                return (
                  <div className="flex flex-col gap-2">
                    {candidates.map(c => (
                      <div key={c} className="flex items-center justify-between gap-3">
                        <a className="truncate text-primary underline" href={c} target="_blank" rel="noreferrer">{c}</a>
                        <div className="flex items-center gap-2">
                          <button
                            className="rounded-sm bg-muted/60 px-2 py-1 text-xs"
                            onClick={() => {
                              try { localStorage.setItem('OTHER_APP_URL_OVERRIDE', c); setUrlInput(c); } catch {}
                              window.open(c, '_blank', 'noopener');
                            }}
                          >Open</button>
                          <button
                            className="rounded-sm bg-muted/30 px-2 py-1 text-xs"
                            onClick={async () => {
                              setTesting(true);
                              try {
                                const res = await probeFirstReachable([c], 1100, { excludeOrigins: [window.location.origin] });
                                if (res) {
                                  try { localStorage.setItem('OTHER_APP_URL_OVERRIDE', res); setUrlInput(res); } catch {}
                                  toast({ title: 'Reachable', description: res, variant: 'success' });
                                } else {
                                  toast({ title: 'Not reachable', description: c, variant: 'destructive' });
                                }
                              } finally { setTesting(false); }
                            }}
                            disabled={testing}
                          >{testing ? 'Testing…' : 'Test'}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              <div className="mt-3 text-xs text-muted-foreground/70">Tip: use the "Open" button next to a candidate to guarantee navigation is treated as user-initiated (prevents popup blockers).</div>
            </div>
          </div>

          <DialogFooter>
            <div className="flex gap-2">
              <button className="rounded-md bg-muted px-3 py-2 text-sm" onClick={() => setShowSetUrl(false)}>Cancel</button>
              <button
                className="rounded-md bg-primary px-3 py-2 text-sm text-white"
                onClick={() => {
                  if (!urlInput || !/^https?:\/\//.test(urlInput.trim())) {
                    toast({ title: 'Invalid URL', description: 'Please enter a valid URL including http:// or https://', variant: 'destructive' });
                    return;
                  }
                  try { localStorage.setItem('OTHER_APP_URL_OVERRIDE', urlInput.trim()); } catch {}
                  setShowSetUrl(false);
                  window.open(urlInput.trim(), '_blank', 'noopener');
                }}
              >
                Save & Open
              </button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
