import { Express } from "express";
import { createHttpApp } from "../adapters/in/http/createApp.js";
import { FixedClock } from "../adapters/out/clock/FixedClock.js";
import { SystemClock } from "../adapters/out/clock/SystemClock.js";
import { ConsoleNotifier } from "../adapters/out/notifier/ConsoleNotifier.js";
import { FileNotifier } from "../adapters/out/notifier/FileNotifier.js";
import { FileReservationRepository } from "../adapters/out/persistence/file/FileReservationRepository.js";
import { FileRoomRepository } from "../adapters/out/persistence/file/FileRoomRepository.js";
import { InMemoryReservationRepository } from "../adapters/out/persistence/in-memory/InMemoryReservationRepository.js";
import { InMemoryRoomRepository } from "../adapters/out/persistence/in-memory/InMemoryRoomRepository.js";
import { Room } from "../core/domain/Room.js";
import { Clock } from "../core/ports/out/Clock.js";
import { Notifier } from "../core/ports/out/Notifier.js";
import { ReservationRepository } from "../core/ports/out/ReservationRepository.js";
import { RoomRepository } from "../core/ports/out/RoomRepository.js";
import { CancelReservationService } from "../core/services/CancelReservationService.js";
import { GetRoomAgendaService } from "../core/services/GetRoomAgendaService.js";
import { ListRoomsService } from "../core/services/ListRoomsService.js";
import { RegisterRoomService } from "../core/services/RegisterRoomService.js";
import { ReserveRoomService } from "../core/services/ReserveRoomService.js";

export type RepoType = "memory" | "file";
export type NotifierType = "console" | "file";
export type ClockType = "system" | "fixed";

export interface AppConfig {
  port: number;
  repoType: RepoType;
  notifierType: NotifierType;
  clockType: ClockType;
  dataDir: string;
  notifierLogFile: string;
  fixedClockIso: string;
}

const DEFAULT_ROOMS = [
  { name: "Sala Turing", capacity: 6 },
  { name: "Sala Lovelace", capacity: 4 },
  { name: "Sala Dijkstra", capacity: 10 },
];

export function loadConfigFromEnv(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const repoType = env.REPO_TYPE === "memory" ? "memory" : "file";
  const notifierType = env.NOTIFIER_TYPE === "file" ? "file" : "console";
  const clockType = env.CLOCK_TYPE === "fixed" ? "fixed" : "system";

  return {
    port: Number(env.PORT ?? 3000),
    repoType,
    notifierType,
    clockType,
    dataDir: env.DATA_DIR ?? "./data",
    notifierLogFile: env.NOTIFIER_LOG_FILE ?? "./data/notifications.log",
    fixedClockIso: env.FIXED_CLOCK_ISO ?? "2026-12-02T09:00:00",
  };
}

async function seedDefaultRooms(roomRepository: RoomRepository): Promise<void> {
  const existing = await roomRepository.findAll();
  if (existing.length > 0) {
    return;
  }

  for (const roomData of DEFAULT_ROOMS) {
    await roomRepository.save(Room.create(roomData));
  }
}

export async function buildApplication(config: AppConfig): Promise<{
  app: Express;
  config: AppConfig;
}> {
  let roomRepository: RoomRepository;
  let reservationRepository: ReservationRepository;

  if (config.repoType === "memory") {
    roomRepository = new InMemoryRoomRepository();
    reservationRepository = new InMemoryReservationRepository();
  } else {
    roomRepository = new FileRoomRepository(config.dataDir);
    reservationRepository = new FileReservationRepository(config.dataDir);
  }

  const notifier: Notifier =
    config.notifierType === "file"
      ? new FileNotifier(config.notifierLogFile)
      : new ConsoleNotifier();

  const clock: Clock =
    config.clockType === "fixed" ? new FixedClock(config.fixedClockIso) : new SystemClock();

  await seedDefaultRooms(roomRepository);

  const registerRoom = new RegisterRoomService(roomRepository);
  const listRooms = new ListRoomsService(roomRepository);
  const reserveRoom = new ReserveRoomService(
    roomRepository,
    reservationRepository,
    notifier,
    clock,
  );
  const cancelReservation = new CancelReservationService(reservationRepository, notifier, clock);
  const getRoomAgenda = new GetRoomAgendaService(roomRepository, reservationRepository);

  const app = createHttpApp({
    registerRoom,
    listRooms,
    reserveRoom,
    cancelReservation,
    getRoomAgenda,
    activeAdapters: {
      repository: config.repoType,
      notifier: config.notifierType,
      clock: config.clockType,
    },
  });

  return { app, config };
}
