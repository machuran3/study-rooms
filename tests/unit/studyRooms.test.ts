import { beforeEach, describe, expect, it } from "vitest";
import { FixedClock } from "../../src/adapters/out/clock/FixedClock.js";
import { InMemoryReservationRepository } from "../../src/adapters/out/persistence/in-memory/InMemoryReservationRepository.js";
import { InMemoryRoomRepository } from "../../src/adapters/out/persistence/in-memory/InMemoryRoomRepository.js";
import { ConflictError, ValidationError } from "../../src/core/domain/DomainError.js";
import { NotificationMessage, Notifier } from "../../src/core/ports/out/Notifier.js";
import { CancelReservationService } from "../../src/core/services/CancelReservationService.js";
import { GetRoomAgendaService } from "../../src/core/services/GetRoomAgendaService.js";
import { RegisterRoomService } from "../../src/core/services/RegisterRoomService.js";
import { ReserveRoomService } from "../../src/core/services/ReserveRoomService.js";

class SpyNotifier implements Notifier {
  public readonly messages: NotificationMessage[] = [];

  public async notify(message: NotificationMessage): Promise<void> {
    this.messages.push(message);
  }
}

describe("Study Rooms Core Services (Unit Tests)", () => {
  let roomRepo: InMemoryRoomRepository;
  let reservationRepo: InMemoryReservationRepository;
  let notifier: SpyNotifier;
  let clock: FixedClock;
  let registerRoom: RegisterRoomService;
  let reserveRoom: ReserveRoomService;
  let cancelReservation: CancelReservationService;
  let getRoomAgenda: GetRoomAgendaService;

  beforeEach(async () => {
    roomRepo = new InMemoryRoomRepository();
    reservationRepo = new InMemoryReservationRepository();
    notifier = new SpyNotifier();
    clock = new FixedClock(new Date(2026, 11, 2, 9, 0, 0)); // 2026-12-02 09:00 local time

    registerRoom = new RegisterRoomService(roomRepo);
    reserveRoom = new ReserveRoomService(roomRepo, reservationRepo, notifier, clock);
    cancelReservation = new CancelReservationService(reservationRepo, notifier, clock);
    getRoomAgenda = new GetRoomAgendaService(roomRepo, reservationRepo);

    await registerRoom.execute({ name: "Sala Turing", capacity: 6 });
  });

  it("registers a room with unique name and positive capacity", async () => {
    const room = await registerRoom.execute({ name: "Sala Lovelace", capacity: 4 });
    expect(room.name).toBe("Sala Lovelace");
    expect(room.capacity).toBe(4);
  });

  it("rejects registering a room with a duplicate name", async () => {
    await expect(registerRoom.execute({ name: "sala turing", capacity: 8 })).rejects.toThrowError(
      ConflictError,
    );
  });

  it("rejects registering a room with capacity <= 0", async () => {
    await expect(registerRoom.execute({ name: "Sala Zero", capacity: 0 })).rejects.toThrowError(
      ValidationError,
    );
  });

  it("allows reservation at opening (08:00) on future date and up to closing (20:00)", async () => {
    const morning = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Ana Perez",
      requesterEmail: "ana@example.com",
      date: "2026-12-03",
      startTime: "08:00",
      durationMinutes: 60,
    });
    expect(morning.timeSlot.startTime).toBe("08:00");
    expect(morning.timeSlot.endTime).toBe("09:00");

    const evening = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Luis Gomez",
      requesterEmail: "luis@example.com",
      date: "2026-12-03",
      startTime: "18:00",
      durationMinutes: 120,
    });
    expect(evening.timeSlot.endTime).toBe("20:00");
  });

  it("rejects reservation starting before 08:00", async () => {
    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-03",
        startTime: "07:30",
        durationMinutes: 60,
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects reservation ending after 20:00 (personalized closing hour)", async () => {
    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-03",
        startTime: "19:00",
        durationMinutes: 90,
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects reservation with duration <= 0", async () => {
    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-03",
        startTime: "10:00",
        durationMinutes: 0,
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects reservation with duration not multiple of 30 minutes", async () => {
    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-03",
        startTime: "10:00",
        durationMinutes: 45,
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects reservation exceeding maximum duration of 4 hours (240 minutes)", async () => {
    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-03",
        startTime: "10:00",
        durationMinutes: 270,
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects overlapping active reservation on the same room and date", async () => {
    await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Ana Perez",
      requesterEmail: "ana@example.com",
      date: "2026-12-02",
      startTime: "10:00",
      durationMinutes: 120,
    });

    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Carlos Ruiz",
        requesterEmail: "carlos@example.com",
        date: "2026-12-02",
        startTime: "11:00",
        durationMinutes: 60,
      }),
    ).rejects.toThrowError(ConflictError);
  });

  it("allows back-to-back reservation starting exactly when previous ends", async () => {
    await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Ana Perez",
      requesterEmail: "ana@example.com",
      date: "2026-12-02",
      startTime: "10:00",
      durationMinutes: 120,
    });

    const second = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Carlos Ruiz",
      requesterEmail: "carlos@example.com",
      date: "2026-12-02",
      startTime: "12:00",
      durationMinutes: 60,
    });

    expect(second.timeSlot.startTime).toBe("12:00");
    expect(second.timeSlot.endTime).toBe("13:00");
  });

  it("allows reserving a slot after the previous reservation was cancelled", async () => {
    const first = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Ana Perez",
      requesterEmail: "ana@example.com",
      date: "2026-12-02",
      startTime: "14:00",
      durationMinutes: 60,
    });

    await cancelReservation.execute({ reservationId: first.id });

    const replacement = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Carlos Ruiz",
      requesterEmail: "carlos@example.com",
      date: "2026-12-02",
      startTime: "14:00",
      durationMinutes: 60,
    });

    expect(replacement.status).toBe("ACTIVE");
  });

  it("rejects reservation in the past according to system clock", async () => {
    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-02",
        startTime: "08:30",
        durationMinutes: 60,
      }),
    ).rejects.toThrowError(ValidationError);

    await expect(
      reserveRoom.execute({
        roomName: "Sala Turing",
        requesterName: "Ana Perez",
        requesterEmail: "ana@example.com",
        date: "2026-12-01",
        startTime: "10:00",
        durationMinutes: 60,
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("sends notifications on reservation and cancellation", async () => {
    const reservation = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Ana Perez",
      requesterEmail: "ana@example.com",
      date: "2026-12-02",
      startTime: "10:00",
      durationMinutes: 60,
    });

    await cancelReservation.execute({ reservationId: reservation.id });

    expect(notifier.messages).toHaveLength(2);
    expect(notifier.messages[0].subject).toContain("confirmada");
    expect(notifier.messages[1].subject).toContain("cancelada");
  });

  it("returns active reservations for a room sorted chronologically", async () => {
    const afternoon = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Luis",
      requesterEmail: "luis@example.com",
      date: "2026-12-02",
      startTime: "15:00",
      durationMinutes: 60,
    });

    await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Ana",
      requesterEmail: "ana@example.com",
      date: "2026-12-02",
      startTime: "10:00",
      durationMinutes: 60,
    });

    const cancelled = await reserveRoom.execute({
      roomName: "Sala Turing",
      requesterName: "Maria",
      requesterEmail: "maria@example.com",
      date: "2026-12-02",
      startTime: "12:00",
      durationMinutes: 60,
    });
    await cancelReservation.execute({ reservationId: cancelled.id });

    const agenda = await getRoomAgenda.execute({
      roomName: "Sala Turing",
      date: "2026-12-02",
    });

    expect(agenda).toHaveLength(2);
    expect(agenda[0].timeSlot.startTime).toBe("10:00");
    expect(agenda[1].id).toBe(afternoon.id);
  });
});
