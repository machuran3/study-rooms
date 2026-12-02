import { ConflictError, NotFoundError } from "../domain/DomainError.js";
import { Reservation } from "../domain/Reservation.js";
import { TimeSlot } from "../domain/TimeSlot.js";
import { ReserveRoomInput, ReserveRoomUseCase } from "../ports/in/ReserveRoomUseCase.js";
import { Clock } from "../ports/out/Clock.js";
import { Notifier } from "../ports/out/Notifier.js";
import { ReservationRepository } from "../ports/out/ReservationRepository.js";
import { RoomRepository } from "../ports/out/RoomRepository.js";

export class ReserveRoomService implements ReserveRoomUseCase {
  constructor(
    private readonly roomRepository: RoomRepository,
    private readonly reservationRepository: ReservationRepository,
    private readonly notifier: Notifier,
    private readonly clock: Clock,
  ) {}

  public async execute(input: ReserveRoomInput): Promise<Reservation> {
    const trimmedRoomName = input.roomName?.trim() ?? "";
    const room = await this.roomRepository.findByName(trimmedRoomName);
    if (!room) {
      throw new NotFoundError(`No se encontró la sala '${trimmedRoomName}'.`);
    }

    const now = this.clock.now();
    const timeSlot = TimeSlot.create({
      date: input.date,
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      now,
    });

    const activeReservations = await this.reservationRepository.findActiveByRoomAndDate(
      room.id,
      timeSlot.date,
    );

    const overlapping = activeReservations.find((existing) => existing.timeSlot.overlaps(timeSlot));
    if (overlapping) {
      throw new ConflictError(
        `La sala '${room.name}' ya tiene una reserva activa (${overlapping.timeSlot.startTime} - ${overlapping.timeSlot.endTime}) que se solapa con el horario solicitado (${timeSlot.startTime} - ${timeSlot.endTime}).`,
      );
    }

    const reservation = Reservation.create({
      roomId: room.id,
      roomName: room.name,
      requesterName: input.requesterName,
      requesterEmail: input.requesterEmail,
      timeSlot,
      now,
    });

    await this.reservationRepository.save(reservation);

    await this.notifier.notify({
      recipientName: reservation.requesterName,
      recipientEmail: reservation.requesterEmail,
      subject: `Reserva confirmada: ${room.name}`,
      body: `Hola ${reservation.requesterName}, tu reserva en '${room.name}' para el ${timeSlot.date} de ${timeSlot.startTime} a ${timeSlot.endTime} fue confirmada (ID: ${reservation.id}).`,
      timestamp: now.toISOString(),
    });

    return reservation;
  }
}
