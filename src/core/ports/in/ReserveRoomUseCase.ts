import { Reservation } from "../../domain/Reservation.js";

export interface ReserveRoomInput {
  roomName: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startTime: string;
  durationMinutes: number;
}

export interface ReserveRoomUseCase {
  execute(input: ReserveRoomInput): Promise<Reservation>;
}
