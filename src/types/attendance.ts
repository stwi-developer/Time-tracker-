export type AttendanceStatus = 'idle' | 'working' | 'on-break';

export type AttendanceEventType = 'check-in' | 'break-start' | 'break-end' | 'check-out';

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface AttendanceEvent {
  id: string;
  type: AttendanceEventType;
  timestamp: Date;
  location: LocationData;
  selfieUrl: string;
}

export interface AttendanceState {
  status: AttendanceStatus;
  events: AttendanceEvent[];
  shiftStartTime: Date | null;
  breakStartTime: Date | null;
  totalBreakTime: number;
}
