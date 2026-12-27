export interface AttendancePolicyConfig {
  targetRatio: number;      // e.g. 0.75
  lateCredit: number;       // e.g. 1.0
  excusedCredit: number;    // e.g. 1.0
  onDutyCredit: number;     // e.g. 1.0
  theoryWeight: number;     // e.g. 1.0
  labWeight: number;        // e.g. 1.0
}

export const DEFAULT_ATTENDANCE_POLICY: AttendancePolicyConfig = {
  targetRatio: 0.75,
  lateCredit: 1.0,
  excusedCredit: 1.0,
  onDutyCredit: 1.0,
  theoryWeight: 1.0,
  labWeight: 1.0,
};

export interface AttendanceCalculationResult {
  attendedUnits: number;
  conductedUnits: number;
  missedUnits: number;
  percentage: number | null; // null when conductedUnits === 0
  targetRatio: number;
  targetPercent: number;
  additionalClassesNeeded: number | null; // null when conductedUnits === 0 or targetRatio >= 1
  maxFutureClassesMissable: number | null; // null when conductedUnits === 0 or targetRatio <= 0
  meetsTarget: boolean | null;
  statusLabel: string;
}

/**
 * Pure, deterministic server-side attendance calculator.
 * Handles edge cases: 0 conducted classes, 0% target, 100% target, floating-point rounding.
 */
export function calculateAttendanceMetrics(
  attendedUnits: number,
  conductedUnits: number,
  targetRatio: number = 0.75,
): AttendanceCalculationResult {
  const safeA = Math.max(0, Number(attendedUnits) || 0);
  const safeT = Math.max(0, Number(conductedUnits) || 0);
  const safeR = Math.min(1, Math.max(0, Number(targetRatio)));

  if (safeT <= 0) {
    return {
      attendedUnits: 0,
      conductedUnits: 0,
      missedUnits: 0,
      percentage: null,
      targetRatio: safeR,
      targetPercent: Math.round(safeR * 10000) / 100,
      additionalClassesNeeded: null,
      maxFutureClassesMissable: null,
      meetsTarget: null,
      statusLabel: 'No attendance available',
    };
  }

  const pct = Math.round((safeA / safeT) * 10000) / 100;
  const meets = safeA / safeT + 1e-12 >= safeR;

  let additionalNeeded: number | null = 0;
  if (safeR >= 1) {
    additionalNeeded = safeA < safeT ? null : 0; // impossible to reach 100% once missed
  } else if (!meets) {
    const raw = (safeR * safeT - safeA) / (1 - safeR);
    additionalNeeded = Math.max(0, Math.ceil(raw - 1e-12));
  }

  let maxMissable: number | null = 0;
  if (safeR <= 0) {
    maxMissable = null; // unlimited
  } else if (meets) {
    const raw = safeA / safeR - safeT;
    maxMissable = Math.max(0, Math.floor(raw + 1e-12));
  }

  return {
    attendedUnits: Math.round(safeA * 100) / 100,
    conductedUnits: Math.round(safeT * 100) / 100,
    missedUnits: Math.round(Math.max(0, safeT - safeA) * 100) / 100,
    percentage: pct,
    targetRatio: safeR,
    targetPercent: Math.round(safeR * 10000) / 100,
    additionalClassesNeeded: additionalNeeded,
    maxFutureClassesMissable: maxMissable,
    meetsTarget: meets,
    statusLabel: meets ? 'On Track' : 'Below Target',
  };
}

export function creditForStatus(
  status: string,
  policy: AttendancePolicyConfig = DEFAULT_ATTENDANCE_POLICY,
): number {
  switch (String(status || '').toUpperCase()) {
    case 'PRESENT': return 1.0;
    case 'LATE': return policy.lateCredit;
    case 'EXCUSED': return policy.excusedCredit;
    case 'ON_DUTY': return policy.onDutyCredit;
    case 'ABSENT':
    default:
      return 0.0;
  }
}

export function calculateAggregateFromRecords(
  records: Array<{ status: string; sessionType?: string }>,
  policy: AttendancePolicyConfig = DEFAULT_ATTENDANCE_POLICY,
): AttendanceCalculationResult {
  let attended = 0;
  let conducted = 0;
  for (const r of records) {
    const isLab = String(r.sessionType || '').toLowerCase().includes('lab');
    const weight = isLab ? policy.labWeight : policy.theoryWeight;
    conducted += weight;
    attended += creditForStatus(r.status, policy) * weight;
  }
  return calculateAttendanceMetrics(attended, conducted, policy.targetRatio);
}

