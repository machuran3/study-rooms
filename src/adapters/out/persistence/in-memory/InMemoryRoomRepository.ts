import { Room } from "../../../../core/domain/Room.js";
import { RoomRepository } from "../../../../core/ports/out/RoomRepository.js";

export class InMemoryRoomRepository implements RoomRepository {
  private readonly rooms = new Map<string, Room>();

  public async save(room: Room): Promise<void> {
    this.rooms.set(room.id, room);
  }

  public async findByName(name: string): Promise<Room | null> {
    const normalized = name.trim().toLowerCase();
    for (const room of this.rooms.values()) {
      if (room.name.toLowerCase() === normalized) {
        return room;
      }
    }
    return null;
  }

  public async findAll(): Promise<Room[]> {
    return Array.from(this.rooms.values());
  }
}
