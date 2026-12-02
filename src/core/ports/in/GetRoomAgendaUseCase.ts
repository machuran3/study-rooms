import { Reservation } from "../../domain/Reservation.js";

export interface GetRoomAgendaInput {
  roomName: string;
  date: string;
}

export interface GetRoomAgendaUseCase {
  execute(input: GetRoomAgendaInput): Promise<Reservation[]>;
}
