import { NotFoundError } from "../domain/DomainError.js";
import { Reservation } from "../domain/Reservation.js";
import {
  CancelReservationInput,
  CancelReservationUseCase,
} from "../ports/in/CancelReservationUseCase.js";
import { Clock } from "../ports/out/Clock.js";
import { Notifier } from "../ports/out/Notifier.js";
import { ReservationRepository } from "../ports/out/ReservationRepository.js";

export class CancelReservationService implements CancelReservationUseCase {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly notifier: Notifier,
    private readonly clock: Clock,
  ) {}

  public async execute(input: CancelReservationInput): Promise<Reservation> {
    const reservation = await this.reservationRepository.findById(input.reservationId);
    if (!reservation) {
      throw new NotFoundError(`No se encontró la reserva con ID '${input.reservationId}'.`);
    }

    reservation.cancel();
    await this.reservationRepository.save(reservation);

    await this.notifier.notify({
      recipientName: reservation.requesterName,
      recipientEmail: reservation.requesterEmail,
      subject: `Reserva cancelada: ${reservation.roomName}`,
      body: `Hola ${reservation.requesterName}, tu reserva en '${reservation.roomName}' para el ${reservation.timeSlot.date} (${reservation.timeSlot.startTime} - ${reservation.timeSlot.endTime}) ha sido cancelada (ID: ${reservation.id}).`,
      timestamp: this.clock.now().toISOString(),
    });

    return reservation;
  }
}
