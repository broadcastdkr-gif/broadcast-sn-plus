/**
 * Types pour le système d'alertes broadcast
 */
export type ProgramType = 'LIVE' | 'REPLAY' | 'PAD' | 'ADS' | 'SPECIAL';
export type OpStatus = 'DRAFT' | 'READY' | 'AIRED' | 'CANCELLED' | 'DELAYED' | 'OVERRUN' | 'SKIPPED' | 'MANUAL_OVERRIDE';
export interface Program {
    id: string;
    title: string;
    startTime: string;
    endTime: string;
    durationMin: number;
    type: ProgramType;
    category: string;
    opStatus: OpStatus;
    days: number[];
    description?: string | null;
}
export interface DailyScheduleBlock {
    period: 'MORNING' | 'EVENING';
    startTime: string;
    endTime: string;
    programs: Program[];
    hasGap: boolean;
    gridName?: string;
}
export interface PreparationAlert {
    program: Program;
    alertType: 'DIRECT' | 'COMMERCIAL' | 'SPECIAL';
    minutesBefore: number;
    scheduledTime: Date;
}
export interface OnAirAlert {
    program: Program;
    timeRemaining: number;
    startedAt: Date;
}
export interface AnomalyAlert {
    type: 'NOT_STARTED' | 'DELAYED' | 'OVERRUN' | 'SKIPPED' | 'MANUAL_OVERRIDE';
    program: Program;
    expectedTime?: string;
    actualTime?: string;
    message: string;
}
export interface EndOfServiceReport {
    date: Date;
    totalPrograms: number;
    directCount: number;
    commercialCount: number;
    specialCount: number;
    incidents: AnomalyAlert[];
    summary: string;
    gridName?: string;
}
//# sourceMappingURL=types.d.ts.map