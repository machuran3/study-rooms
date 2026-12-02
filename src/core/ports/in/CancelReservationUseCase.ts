import { Reservation } from "../../domain/Reservation.js";

export interface CancelReservationInput {
  reservationId: string;
}

export interface CancelReservationUseCase {
  execute(input: CancelReservationInput): Promise<Reservation>;
}
