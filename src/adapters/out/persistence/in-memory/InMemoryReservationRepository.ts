import { Reservation } from "../../../../core/domain/Reservation.js";
import { ReservationRepository } from "../../../../core/ports/out/ReservationRepository.js";

export class InMemoryReservationRepository implements ReservationRepository {
  private readonly reservations = new Map<string, Reservation>();

  public async save(reservation: Reservation): Promise<void> {
    this.reservations.set(reservation.id, reservation);
  }

  public async findById(id: string): Promise<Reservation | null> {
    return this.reservations.get(id) ?? null;
  }

  public async findActiveByRoomAndDate(roomId: string, date: string): Promise<Reservation[]> {
    const results: Reservation[] = [];
    for (const reservation of this.reservations.values()) {
      if (
        reservation.isActive() &&
        reservation.roomId === roomId &&
        reservation.timeSlot.date === date
      ) {
        results.push(reservation);
      }
    }
    return results;
  }
}
