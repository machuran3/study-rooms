import { ConflictError, ValidationError } from "./DomainError.js";
import { TimeSlot } from "./TimeSlot.js";

export type ReservationStatus = "ACTIVE" | "CANCELLED";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ReservationProps {
  id: string;
  roomId: string;
  roomName: string;
  requesterName: string;
  requesterEmail: string;
  timeSlot: TimeSlot;
  status: ReservationStatus;
  createdAt: string;
}

export class Reservation {
  public readonly id: string;
  public readonly roomId: string;
  public readonly roomName: string;
  public readonly requesterName: string;
  public readonly requesterEmail: string;
  public readonly timeSlot: TimeSlot;
  private _status: ReservationStatus;
  public readonly createdAt: string;

  private constructor(props: ReservationProps) {
    this.id = props.id;
    this.roomId = props.roomId;
    this.roomName = props.roomName;
    this.requesterName = props.requesterName;
    this.requesterEmail = props.requesterEmail;
    this.timeSlot = props.timeSlot;
    this._status = props.status;
    this.createdAt = props.createdAt;
  }

  public get status(): ReservationStatus {
    return this._status;
  }

  public static create(params: {
    id?: string;
    roomId: string;
    roomName: string;
    requesterName: string;
    requesterEmail: string;
    timeSlot: TimeSlot;
    now: Date;
  }): Reservation {
    const requesterName = params.requesterName?.trim();
    if (!requesterName) {
      throw new ValidationError("El nombre del solicitante es obligatorio.");
    }

    const requesterEmail = params.requesterEmail?.trim();
    if (!requesterEmail || !EMAIL_REGEX.test(requesterEmail)) {
      throw new ValidationError("El correo del solicitante no tiene un formato válido.");
    }

    return new Reservation({
      id: params.id ?? globalThis.crypto.randomUUID(),
      roomId: params.roomId,
      roomName: params.roomName,
      requesterName,
      requesterEmail,
      timeSlot: params.timeSlot,
      status: "ACTIVE",
      createdAt: params.now.toISOString(),
    });
  }

  public static rehydrate(props: ReservationProps): Reservation {
    return new Reservation(props);
  }

  public isActive(): boolean {
    return this._status === "ACTIVE";
  }

  public cancel(): void {
    if (this._status === "CANCELLED") {
      throw new ConflictError("La reserva ya fue cancelada previamente.");
    }
    this._status = "CANCELLED";
  }
}
