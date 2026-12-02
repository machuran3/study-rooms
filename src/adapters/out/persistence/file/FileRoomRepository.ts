import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Room } from "../../../../core/domain/Room.js";
import { RoomRepository } from "../../../../core/ports/out/RoomRepository.js";

interface StoredRoomRecord {
  id: string;
  name: string;
  capacity: number;
}

export class FileRoomRepository implements RoomRepository {
  private readonly filePath: string;

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, "rooms.json");
  }

  private async readRecords(): Promise<StoredRoomRecord[]> {
    try {
      const raw = await readFile(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as StoredRoomRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  private async writeRecords(records: StoredRoomRecord[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(records, null, 2), "utf-8");
  }

  private toDomain(record: StoredRoomRecord): Room {
    return Room.rehydrate({
      id: record.id,
      name: record.name,
      capacity: record.capacity,
    });
  }

  private toRecord(room: Room): StoredRoomRecord {
    return {
      id: room.id,
      name: room.name,
      capacity: room.capacity,
    };
  }

  public async save(room: Room): Promise<void> {
    const records = await this.readRecords();
    const index = records.findIndex((item) => item.id === room.id);
    const record = this.toRecord(room);

    if (index >= 0) {
      records[index] = record;
    } else {
      records.push(record);
    }

    await this.writeRecords(records);
  }

  public async findByName(name: string): Promise<Room | null> {
    const normalized = name.trim().toLowerCase();
    const records = await this.readRecords();
    const found = records.find((item) => item.name.toLowerCase() === normalized);
    return found ? this.toDomain(found) : null;
  }

  public async findAll(): Promise<Room[]> {
    const records = await this.readRecords();
    return records.map((record) => this.toDomain(record));
  }
}
