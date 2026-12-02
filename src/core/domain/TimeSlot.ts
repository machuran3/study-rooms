import { BUSINESS_RULES } from "./BusinessRules.js";
import { ValidationError } from "./DomainError.js";

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_REGEX = /^(\d{2}):(\d{2})$/;

export function validateDateString(dateStr: string): string {
  const match = DATE_REGEX.exec(dateStr);
  if (!match) {
    throw new ValidationError("La fecha debe tener el formato YYYY-MM-DD.");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new ValidationError(`La fecha '${dateStr}' no es una fecha válida.`);
  }

  return dateStr;
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = TIME_REGEX.exec(timeStr);
  if (!match) {
    throw new ValidationError("La hora debe tener el formato HH:MM (24 horas).");
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new ValidationError(`La hora '${timeStr}' no es válida.`);
  }

  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function toLocalDateAndMinutes(now: Date): { date: string; minutes: number } {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const minutes = now.getHours() * 60 + now.getMinutes();

  return {
    date: `${year}-${month}-${day}`,
    minutes,
  };
}

export class TimeSlot {
  public readonly date: string;
  public readonly startTime: string;
  public readonly durationMinutes: number;
  public readonly startMinutes: number;
  public readonly endMinutes: number;
  public readonly endTime: string;

  private constructor(date: string, startMinutes: number, durationMinutes: number) {
    this.date = date;
    this.startMinutes = startMinutes;
    this.durationMinutes = durationMinutes;
    this.endMinutes = startMinutes + durationMinutes;
    this.startTime = formatMinutesToTime(startMinutes);
    this.endTime = formatMinutesToTime(this.endMinutes);
  }

  public static create(params: {
    date: string;
    startTime: string;
    durationMinutes: number;
    now: Date;
  }): TimeSlot {
    const validDate = validateDateString(params.date);
    const startMinutes = parseTimeToMinutes(params.startTime);
    const { durationMinutes, now } = params;

    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      throw new ValidationError("La duración debe ser mayor que cero minutos.");
    }

    if (durationMinutes % BUSINESS_RULES.DURATION_STEP_MINUTES !== 0) {
      throw new ValidationError(
        `La duración debe ser múltiplo de ${BUSINESS_RULES.DURATION_STEP_MINUTES} minutos.`,
      );
    }

    if (durationMinutes > BUSINESS_RULES.MAX_DURATION_MINUTES) {
      throw new ValidationError(
        `La duración máxima permitida es de ${BUSINESS_RULES.MAX_DURATION_HOURS} horas (${BUSINESS_RULES.MAX_DURATION_MINUTES} minutos).`,
      );
    }

    const endMinutes = startMinutes + durationMinutes;
    if (
      startMinutes < BUSINESS_RULES.OPENING_MINUTES ||
      endMinutes > BUSINESS_RULES.CLOSING_MINUTES
    ) {
      throw new ValidationError(
        `La reserva debe estar dentro del horario de atención (${formatMinutesToTime(BUSINESS_RULES.OPENING_MINUTES)} a ${formatMinutesToTime(BUSINESS_RULES.CLOSING_MINUTES)}).`,
      );
    }

    const current = toLocalDateAndMinutes(now);
    if (
      validDate < current.date ||
      (validDate === current.date && startMinutes < current.minutes)
    ) {
      throw new ValidationError(
        "No se puede reservar en una fecha u hora pasada según el reloj del sistema.",
      );
    }

    return new TimeSlot(validDate, startMinutes, durationMinutes);
  }

  public static rehydrate(params: {
    date: string;
    startTime: string;
    durationMinutes: number;
  }): TimeSlot {
    const validDate = validateDateString(params.date);
    const startMinutes = parseTimeToMinutes(params.startTime);
    return new TimeSlot(validDate, startMinutes, params.durationMinutes);
  }

  public overlaps(other: TimeSlot): boolean {
    if (this.date !== other.date) {
      return false;
    }
    return this.startMinutes < other.endMinutes && other.startMinutes < this.endMinutes;
  }
}
