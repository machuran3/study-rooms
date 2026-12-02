import express, { Express, NextFunction, Request, Response } from "express";
import { BUSINESS_RULES } from "../../../core/domain/BusinessRules.js";
import {
  ConflictError,
  DomainError,
  NotFoundError,
  ValidationError,
} from "../../../core/domain/DomainError.js";
import { Reservation } from "../../../core/domain/Reservation.js";
import { Room } from "../../../core/domain/Room.js";
import { CancelReservationUseCase } from "../../../core/ports/in/CancelReservationUseCase.js";
import { GetRoomAgendaUseCase } from "../../../core/ports/in/GetRoomAgendaUseCase.js";
import { ListRoomsUseCase } from "../../../core/ports/in/ListRoomsUseCase.js";
import { RegisterRoomUseCase } from "../../../core/ports/in/RegisterRoomUseCase.js";
import { ReserveRoomUseCase } from "../../../core/ports/in/ReserveRoomUseCase.js";

export interface HttpAppDependencies {
  registerRoom: RegisterRoomUseCase;
  listRooms: ListRoomsUseCase;
  reserveRoom: ReserveRoomUseCase;
  cancelReservation: CancelReservationUseCase;
  getRoomAgenda: GetRoomAgendaUseCase;
  activeAdapters?: {
    repository: string;
    notifier: string;
    clock: string;
  };
}

function toRoomResponse(room: Room) {
  return {
    id: room.id,
    name: room.name,
    capacity: room.capacity,
  };
}

function toReservationResponse(reservation: Reservation) {
  return {
    id: reservation.id,
    roomId: reservation.roomId,
    roomName: reservation.roomName,
    requesterName: reservation.requesterName,
    requesterEmail: reservation.requesterEmail,
    date: reservation.timeSlot.date,
    startTime: reservation.timeSlot.startTime,
    endTime: reservation.timeSlot.endTime,
    durationMinutes: reservation.timeSlot.durationMinutes,
    status: reservation.status,
    createdAt: reservation.createdAt,
  };
}

export function createHttpApp(deps: HttpAppDependencies): Express {
  const app = express();
  app.use(express.json());

  app.get("/", (_req: Request, res: Response) => {
    res.json({
      system: "Sistema de Reservas de Salas de Estudio",
      author: BUSINESS_RULES.AUTHOR_NAME,
      studentId: BUSINESS_RULES.STUDENT_ID,
      rules: {
        openingHour: `${String(BUSINESS_RULES.OPENING_HOUR).padStart(2, "0")}:00`,
        closingHour: `${String(BUSINESS_RULES.CLOSING_HOUR).padStart(2, "0")}:00`,
        maxDurationHours: BUSINESS_RULES.MAX_DURATION_HOURS,
        durationStepMinutes: BUSINESS_RULES.DURATION_STEP_MINUTES,
      },
      adapters: deps.activeAdapters,
      endpoints: [
        "GET /rooms",
        "POST /rooms",
        "POST /reservations",
        "DELETE /reservations/:id",
        "GET /rooms/:roomName/agenda?date=YYYY-MM-DD",
      ],
    });
  });

  app.get("/rooms", async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const rooms = await deps.listRooms.execute();
      res.json({
        author: BUSINESS_RULES.AUTHOR_NAME,
        count: rooms.length,
        rooms: rooms.map(toRoomResponse),
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/rooms", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, capacity } = req.body ?? {};
      const room = await deps.registerRoom.execute({
        name: String(name ?? ""),
        capacity: Number(capacity),
      });
      res.status(201).json({
        message: "Sala registrada correctamente.",
        room: toRoomResponse(room),
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/reservations", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { roomName, requesterName, requesterEmail, date, startTime, durationMinutes } =
        req.body ?? {};
      const reservation = await deps.reserveRoom.execute({
        roomName: String(roomName ?? ""),
        requesterName: String(requesterName ?? ""),
        requesterEmail: String(requesterEmail ?? ""),
        date: String(date ?? ""),
        startTime: String(startTime ?? ""),
        durationMinutes: Number(durationMinutes),
      });
      res.status(201).json({
        message: "Reserva realizada con éxito.",
        reservation: toReservationResponse(reservation),
      });
    } catch (error) {
      next(error);
    }
  });

  app.delete("/reservations/:id", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reservationId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const reservation = await deps.cancelReservation.execute({
        reservationId,
      });
      res.json({
        message: "Reserva cancelada con éxito.",
        reservation: toReservationResponse(reservation),
      });
    } catch (error) {
      next(error);
    }
  });

  app.get("/rooms/:roomName/agenda", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const roomName = Array.isArray(req.params.roomName)
        ? req.params.roomName[0]
        : req.params.roomName;
      const date = typeof req.query.date === "string" ? req.query.date : "";
      const reservations = await deps.getRoomAgenda.execute({
        roomName,
        date,
      });
      res.json({
        author: BUSINESS_RULES.AUTHOR_NAME,
        roomName,
        date,
        count: reservations.length,
        agenda: reservations.map(toReservationResponse),
      });
    } catch (error) {
      next(error);
    }
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ValidationError) {
      res.status(400).json({ error: error.code, message: error.message });
      return;
    }
    if (error instanceof NotFoundError) {
      res.status(404).json({ error: error.code, message: error.message });
      return;
    }
    if (error instanceof ConflictError) {
      res.status(409).json({ error: error.code, message: error.message });
      return;
    }
    if (error instanceof DomainError) {
      res.status(400).json({ error: error.code, message: error.message });
      return;
    }

    console.error("Unexpected error:", error);
    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      message: "Ocurrió un error interno inesperado.",
    });
  });

  return app;
}
