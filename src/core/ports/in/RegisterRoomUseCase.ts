import { Room } from "../../domain/Room.js";

export interface RegisterRoomInput {
  name: string;
  capacity: number;
}

export interface RegisterRoomUseCase {
  execute(input: RegisterRoomInput): Promise<Room>;
}
