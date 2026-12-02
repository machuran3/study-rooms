import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FileNotifier } from "../../src/adapters/out/notifier/FileNotifier.js";
import { FileReservationRepository } from "../../src/adapters/out/persistence/file/FileReservationRepository.js";
import { FileRoomRepository } from "../../src/adapters/out/persistence/file/FileRoomRepository.js";
import { Reservation } from "../../src/core/domain/Reservation.js";
import { Room } from "../../src/core/domain/Room.js";
import { TimeSlot } from "../../src/core/domain/TimeSlot.js";

describe("File Persistence & Notifier Integration Tests", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), "study-rooms-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("persists rooms across repository instances", async () => {
    const writerRepo = new FileRoomRepository(tempDir);
    const room = Room.create({ name: "Sala Persistente", capacity: 12 });
    await writerRepo.save(room);

    const readerRepo = new FileRoomRepository(tempDir);
    const found = await readerRepo.findByName("Sala Persistente");

    expect(found).not.toBeNull();
    expect(found?.id).toBe(room.id);
    expect(found?.capacity).toBe(12);
  });

  it("persists reservations and cancellations across repository instances", async () => {
    const now = new Date(2026, 11, 2, 9, 0, 0);
    const writerRepo = new FileReservationRepository(tempDir);
    const slot = TimeSlot.create({
      date: "2026-12-03",
      startTime: "10:00",
      durationMinutes: 90,
      now,
    });
    const reservation = Reservation.create({
      roomId: "room-1",
      roomName: "Sala Turing",
      requesterName: "Mauricio Aguilar",
      requesterEmail: "mauricio@example.com",
      timeSlot: slot,
      now,
    });

    await writerRepo.save(reservation);

    const readerRepo = new FileReservationRepository(tempDir);
    const active = await readerRepo.findActiveByRoomAndDate("room-1", "2026-12-03");
    expect(active).toHaveLength(1);
    expect(active[0].id).toBe(reservation.id);

    reservation.cancel();
    await writerRepo.save(reservation);

    const readerAfterCancel = new FileReservationRepository(tempDir);
    const activeAfterCancel = await readerAfterCancel.findActiveByRoomAndDate(
      "room-1",
      "2026-12-03",
    );
    expect(activeAfterCancel).toHaveLength(0);
  });

  it("writes notifications to the configured log file", async () => {
    const logPath = path.join(tempDir, "notifications.log");
    const notifier = new FileNotifier(logPath);

    await notifier.notify({
      recipientName: "Mauricio Aguilar",
      recipientEmail: "mauricio@example.com",
      subject: "Reserva confirmada: Sala Turing",
      body: "Reserva confirmada para las 10:00.",
      timestamp: "2026-12-02T13:00:00.000Z",
    });

    const content = await readFile(logPath, "utf-8");
    expect(content).toContain("Reserva confirmada: Sala Turing");
    expect(content).toContain("mauricio@example.com");
  });
});
