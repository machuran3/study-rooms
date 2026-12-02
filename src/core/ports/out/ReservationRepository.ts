import { Reservation } from "../../domain/Reservation.js";

export interface ReservationRepository {
  save(reservation: Reservation): Promise<void>;
  findById(id: string): Promise<Reservation | null>;
  findActiveByRoomAndDate(roomId: string, date: string): Promise<Reservation[]>;
}
