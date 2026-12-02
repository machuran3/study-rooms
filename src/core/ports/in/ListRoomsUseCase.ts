import { Room } from "../../domain/Room.js";

export interface ListRoomsUseCase {
  execute(): Promise<Room[]>;
}
