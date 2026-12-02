import { NotFoundError } from "../domain/DomainError.js";
import { Reservation } from "../domain/Reservation.js";
import { validateDateString } from "../domain/TimeSlot.js";
import { GetRoomAgendaInput, GetRoomAgendaUseCase } from "../ports/in/GetRoomAgendaUseCase.js";
import { ReservationRepository } from "../ports/out/ReservationRepository.js";
import { RoomRepository } from "../ports/out/RoomRepository.js";

export class GetRoomAgendaService implements GetRoomAgendaUseCase {
  constructor(
    private readonly roomRepository: RoomRepository,
    private readonly reservationRepository: ReservationRepository,
  ) {}

  public async execute(input: GetRoomAgendaInput): Promise<Reservation[]> {
    const validDate = validateDateString(input.date);
    const trimmedRoomName = input.roomName?.trim() ?? "";
    const room = await this.roomRepository.findByName(trimmedRoomName);
    if (!room) {
      throw new NotFoundError(`No se encontró la sala '${trimmedRoomName}'.`);
    }

    const reservations = await this.reservationRepository.findActiveByRoomAndDate(
      room.id,
      validDate,
    );

    return [...reservations].sort((a, b) => a.timeSlot.startMinutes - b.timeSlot.startMinutes);
  }
}
