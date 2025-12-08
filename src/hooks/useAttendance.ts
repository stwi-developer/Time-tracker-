import { useState, useCallback, useEffect } from 'react';
import { AttendanceState, AttendanceEvent, AttendanceEventType, LocationData } from '@/types/attendance';

const SHIFT_DURATION = 8 * 60 * 60 * 1000; // 8 hours in milliseconds

const initialState: AttendanceState = {
  status: 'idle',
  events: [],
  shiftStartTime: null,
  breakStartTime: null,
  totalBreakTime: 0,
};

export function useAttendance() {
  const [state, setState] = useState<AttendanceState>(() => {
    const saved = localStorage.getItem('attendance-state');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...parsed,
        shiftStartTime: parsed.shiftStartTime ? new Date(parsed.shiftStartTime) : null,
        breakStartTime: parsed.breakStartTime ? new Date(parsed.breakStartTime) : null,
        events: parsed.events.map((e: AttendanceEvent) => ({
          ...e,
          timestamp: new Date(e.timestamp),
        })),
      };
    }
    return initialState;
  });

  const [elapsedTime, setElapsedTime] = useState(0);
  const [breakElapsed, setBreakElapsed] = useState(0);

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem('attendance-state', JSON.stringify(state));
  }, [state]);

  // Timer for shift
  useEffect(() => {
    if (state.status === 'idle' || !state.shiftStartTime) {
      setElapsedTime(0);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const start = state.shiftStartTime!.getTime();
      let totalPauseTime = state.totalBreakTime;
      
      if (state.status === 'on-break' && state.breakStartTime) {
        totalPauseTime += now - state.breakStartTime.getTime();
      }
      
      setElapsedTime(now - start - totalPauseTime);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [state.status, state.shiftStartTime, state.breakStartTime, state.totalBreakTime]);

  // Timer for break
  useEffect(() => {
    if (state.status !== 'on-break' || !state.breakStartTime) {
      setBreakElapsed(0);
      return;
    }

    const updateBreakTimer = () => {
      const now = Date.now();
      setBreakElapsed(now - state.breakStartTime!.getTime());
    };

    updateBreakTimer();
    const interval = setInterval(updateBreakTimer, 1000);
    return () => clearInterval(interval);
  }, [state.status, state.breakStartTime]);

  const addEvent = useCallback((type: AttendanceEventType, location: LocationData, selfieUrl: string) => {
    const event: AttendanceEvent = {
      id: crypto.randomUUID(),
      type,
      timestamp: new Date(),
      location,
      selfieUrl,
    };

    setState(prev => {
      const newState = { ...prev, events: [...prev.events, event] };

      switch (type) {
        case 'check-in':
          return { ...newState, status: 'working', shiftStartTime: event.timestamp, totalBreakTime: 0 };
        case 'break-start':
          return { ...newState, status: 'on-break', breakStartTime: event.timestamp };
        case 'break-end':
          const breakDuration = prev.breakStartTime 
            ? event.timestamp.getTime() - prev.breakStartTime.getTime() 
            : 0;
          return { 
            ...newState, 
            status: 'working', 
            breakStartTime: null, 
            totalBreakTime: prev.totalBreakTime + breakDuration 
          };
        case 'check-out':
          return { ...newState, status: 'idle', shiftStartTime: null, breakStartTime: null };
        default:
          return newState;
      }
    });
  }, []);

  const resetDay = useCallback(() => {
    setState(initialState);
    localStorage.removeItem('attendance-state');
  }, []);

  const remainingTime = Math.max(0, SHIFT_DURATION - elapsedTime);
  const progress = Math.min(100, (elapsedTime / SHIFT_DURATION) * 100);

  return {
    ...state,
    elapsedTime,
    breakElapsed,
    remainingTime,
    progress,
    addEvent,
    resetDay,
  };
}
