import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Reservation, ReservationStatus } from "../../../../core/domain/Reservation.js";
import { TimeSlot } from "../../../../core/domain/TimeSlot.js";
import { ReservationRepository } from "../../../../core/ports/out/ReservationRepository.js";

interface StoredReservationRecord {
  id: string;
  roomId: string;
  roomName: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  status: ReservationStatus;
  createdAt: string;
}

export class FileReservationRepository implements ReservationRepository {
  private readonly filePath: string;

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, "reservations.json");
  }

  private async readRecords(): Promise<StoredReservationRecord[]> {
    try {
      const raw = await readFile(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as StoredReservationRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  private async writeRecords(records: StoredReservationRecord[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(records, null, 2), "utf-8");
  }

  private toDomain(record: StoredReservationRecord): Reservation {
    return Reservation.rehydrate({
      id: record.id,
      roomId: record.roomId,
      roomName: record.roomName,
      requesterName: record.requesterName,
      requesterEmail: record.requesterEmail,
      timeSlot: TimeSlot.rehydrate({
        date: record.date,
        startTime: record.startTime,
        durationMinutes: record.durationMinutes,
      }),
      status: record.status,
      createdAt: record.createdAt,
    });
  }

  private toRecord(reservation: Reservation): StoredReservationRecord {
    return {
      id: reservation.id,
      roomId: reservation.roomId,
      roomName: reservation.roomName,
      requesterName: reservation.requesterName,
      requesterEmail: reservation.requesterEmail,
      date: reservation.timeSlot.date,
      startTime: reservation.timeSlot.startTime,
      durationMinutes: reservation.timeSlot.durationMinutes,
      status: reservation.status,
      createdAt: reservation.createdAt,
    };
  }

  public async save(reservation: Reservation): Promise<void> {
    const records = await this.readRecords();
    const index = records.findIndex((item) => item.id === reservation.id);
    const record = this.toRecord(reservation);

    if (index >= 0) {
      records[index] = record;
    } else {
      records.push(record);
    }

    await this.writeRecords(records);
  }

  public async findById(id: string): Promise<Reservation | null> {
    const records = await this.readRecords();
    const found = records.find((item) => item.id === id);
    return found ? this.toDomain(found) : null;
  }

  public async findActiveByRoomAndDate(roomId: string, date: string): Promise<Reservation[]> {
    const records = await this.readRecords();
    return records
      .filter((item) => item.status === "ACTIVE" && item.roomId === roomId && item.date === date)
      .map((item) => this.toDomain(item));
  }
}
