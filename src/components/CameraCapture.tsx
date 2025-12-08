import { useEffect, useRef, useState } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCamera } from '@/hooks/useCamera';
import { cn } from '@/lib/utils';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
  onCancel: () => void;
  actionLabel: string;
}

export function CameraCapture({ onCapture, onCancel, actionLabel }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { isActive, error, startCamera, stopCamera, capturePhoto } = useCamera();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);

  useEffect(() => {
    if (videoRef.current) {
      startCamera(videoRef.current);
    }
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const handleCapture = () => {
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      const photo = capturePhoto();
      if (photo) {
        setCaptured(photo);
        stopCamera();
      }
      setCountdown(null);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, capturePhoto, stopCamera]);

  const handleConfirm = () => {
    if (captured) {
      onCapture(captured);
    }
  };

  const handleRetake = () => {
    setCaptured(null);
    if (videoRef.current) {
      startCamera(videoRef.current);
    }
  };

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/80 backdrop-blur-sm">
        <div className="glass-card rounded-2xl p-8 max-w-md mx-4 text-center animate-scale-in">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
            <Camera className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Camera Access Required</h3>
          <p className="text-muted-foreground mb-6">{error}</p>
          <Button variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-foreground/95 backdrop-blur-sm animate-fade-in">
      <div className="flex items-center justify-between p-4 text-primary-foreground">
        <h2 className="text-lg font-semibold">{actionLabel}</h2>
        <Button variant="ghost" size="icon" onClick={onCancel} className="text-primary-foreground hover:bg-primary-foreground/10">
          <X className="w-6 h-6" />
        </Button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="relative w-full max-w-md aspect-[3/4] rounded-3xl overflow-hidden bg-muted">
          {!captured ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={cn(
                  "w-full h-full object-cover scale-x-[-1]",
                  !isActive && "opacity-0"
                )}
              />
              {!isActive && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-muted-foreground animate-spin" />
                </div>
              )}
              {countdown !== null && (
                <div className="absolute inset-0 flex items-center justify-center bg-foreground/50">
                  <span className="text-8xl font-bold text-primary-foreground animate-pulse">
                    {countdown}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 rounded-3xl border-4 border-primary-foreground/30 pointer-events-none" />
            </>
          ) : (
            <img src={captured} alt="Captured selfie" className="w-full h-full object-cover" />
          )}
        </div>
      </div>

      <div className="p-6 pb-10">
        {!captured ? (
          <Button
            variant="checkin"
            size="xl"
            className="w-full"
            onClick={handleCapture}
            disabled={!isActive || countdown !== null}
          >
            <Camera className="w-5 h-5 mr-2" />
            {countdown !== null ? 'Get Ready...' : 'Capture Selfie'}
          </Button>
        ) : (
          <div className="flex gap-4">
            <Button variant="outline" size="xl" className="flex-1" onClick={handleRetake}>
              Retake
            </Button>
            <Button variant="success" size="xl" className="flex-1" onClick={handleConfirm}>
              Confirm
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
