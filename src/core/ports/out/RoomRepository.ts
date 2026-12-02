import { Room } from "../../domain/Room.js";

export interface RoomRepository {
  save(room: Room): Promise<void>;
  findByName(name: string): Promise<Room | null>;
  findAll(): Promise<Room[]>;
}
