import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApplication } from "../../src/config/container.js";

describe("HTTP REST API Integration Tests", () => {
  async function createTestApp() {
    const { app } = await buildApplication({
      port: 0,
      repoType: "memory",
      notifierType: "console",
      clockType: "fixed",
      dataDir: "./data",
      notifierLogFile: "./data/notifications.log",
      fixedClockIso: "2026-12-02T09:00:00",
    });
    return app;
  }

  it("returns author name and personalized rules on GET /", async () => {
    const app = await createTestApp();
    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.body.author).toBe("Mauricio David Aguilar Rios");
    expect(res.body.rules.closingHour).toBe("20:00");
    expect(res.body.rules.maxDurationHours).toBe(4);
  });

  it("executes all 4 use cases end-to-end via REST endpoints", async () => {
    const app = await createTestApp();

    // 1. Register room
    const roomRes = await request(app).post("/rooms").send({ name: "Sala Hopper", capacity: 8 });
    expect(roomRes.status).toBe(201);

    // 2. Reserve room
    const reserveRes = await request(app).post("/reservations").send({
      roomName: "Sala Hopper",
      requesterName: "Mauricio Aguilar",
      requesterEmail: "mauricio@example.com",
      date: "2026-12-02",
      startTime: "10:00",
      durationMinutes: 120,
    });
    expect(reserveRes.status).toBe(201);
    const reservationId = reserveRes.body.reservation.id;

    // 3. Get agenda
    const agendaRes = await request(app)
      .get("/rooms/Sala%20Hopper/agenda")
      .query({ date: "2026-12-02" });
    expect(agendaRes.status).toBe(200);
    expect(agendaRes.body.count).toBe(1);
    expect(agendaRes.body.agenda[0].id).toBe(reservationId);

    // 4. Cancel reservation
    const cancelRes = await request(app).delete(`/reservations/${reservationId}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.reservation.status).toBe("CANCELLED");
  });

  it("returns clear business error responses when rules are violated", async () => {
    const app = await createTestApp();

    const invalidHours = await request(app).post("/reservations").send({
      roomName: "Sala Turing",
      requesterName: "Mauricio Aguilar",
      requesterEmail: "mauricio@example.com",
      date: "2026-12-02",
      startTime: "19:00",
      durationMinutes: 120,
    });

    expect(invalidHours.status).toBe(400);
    expect(invalidHours.body.error).toBe("VALIDATION_ERROR");
    expect(invalidHours.body.message).toContain("20:00");
  });
});
