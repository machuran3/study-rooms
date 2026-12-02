# Study Rooms Reservation System

A study room reservation REST API built with **Hexagonal Architecture (Ports and Adapters)** in TypeScript and Node.js.

- **Author:** Mauricio David Aguilar Rios
- **Student ID (CI):** `8577622` (`D1 = 2`, `D2 = 2`)
- **Personalized Business Rules:**
  - **Operating Hours:** `08:00` to `20:00` (`18 + (D2 mod 4) = 20:00`)
  - **Maximum Reservation Duration:** `4 hours` / `240 minutes` (`(D1 mod 3) + 2 = 4 hours`)
  - **Duration Step:** Multiples of `30 minutes` (`> 0`)
  - **No Overlaps:** Active reservations on the same room and date cannot overlap (back-to-back reservations are allowed)
  - **No Past Reservations:** Reservations cannot be scheduled in the past according to the `Clock` port
- **Default Sample Rooms:** `Sala Turing` (capacity 6), `Sala Lovelace` (capacity 4), `Sala Dijkstra` (capacity 10)

---

## Tool Versions

- **Node.js:** `v22.23.1`
- **npm:** `10.9.x`
- **TypeScript:** `^5.x`
- **Express:** `^5.x`
- **Vitest:** `^4.x`
- **ESLint:** `^10.x` (`typescript-eslint`)
- **Prettier:** `^3.x`
- **dependency-cruiser:** `^17.x`

---

## Installation & Setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone <your-repo-url>
   cd study-rooms
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. (Optional) Copy `.env.example` to `.env` to customize runtime adapters:
   ```bash
   cp .env.example .env
   ```

---

## Configuration (Switching Adapters)

Adapters are wired in a single composition root (`src/config/container.ts`) using environment variables, without modifying the core:

| Variable            | Values              | Default                    | Description                                                              |
| ------------------- | ------------------- | -------------------------- | ------------------------------------------------------------------------ |
| `PORT`              | Port number         | `3000`                     | HTTP server port                                                         |
| `REPO_TYPE`         | `file` \| `memory`  | `file`                     | Persistence adapter (`File*Repository` vs `InMemory*Repository`)         |
| `NOTIFIER_TYPE`     | `console` \| `file` | `console`                  | Notification adapter (`ConsoleNotifier` vs `FileNotifier`)               |
| `CLOCK_TYPE`        | `system` \| `fixed` | `system`                   | Clock adapter (`SystemClock` vs `FixedClock`)                            |
| `DATA_DIR`          | Directory path      | `./data`                   | Directory for `rooms.json` and `reservations.json` when `REPO_TYPE=file` |
| `NOTIFIER_LOG_FILE` | File path           | `./data/notifications.log` | Log file path when `NOTIFIER_TYPE=file`                                  |
| `FIXED_CLOCK_ISO`   | ISO timestamp       | `2026-12-02T09:00:00`      | Timestamp used when `CLOCK_TYPE=fixed`                                   |

---

## Commands

| Purpose                       | Command                |
| ----------------------------- | ---------------------- |
| Run in development mode       | `npm run dev`          |
| Build TypeScript to `dist/`   | `npm run build`        |
| Run compiled app              | `npm start`            |
| Run all automated tests       | `npm test`             |
| Check formatting (Prettier)   | `npm run format:check` |
| Auto-format code              | `npm run format`       |
| Run linter (ESLint)           | `npm run lint`         |
| Verify hexagonal dependencies | `npm run dep-check`    |

---

## API Endpoints

- `GET /` — System welcome message, author info, business rules, and active adapters
- `GET /rooms` — List registered study rooms
- `POST /rooms` — Register a new study room (`{ "name": "Sala Euler", "capacity": 8 }`)
- `POST /reservations` — Reserve a room (`{ "roomName": "Sala Turing", "requesterName": "...", "requesterEmail": "...", "date": "YYYY-MM-DD", "startTime": "HH:MM", "durationMinutes": 60 }`)
- `DELETE /reservations/:id` — Cancel an active reservation
- `GET /rooms/:roomName/agenda?date=YYYY-MM-DD` — Get active reservations for a room on a date, ordered by start time

---

## Project Structure

```text
study-rooms/
├── src/
│   ├── core/
│   │   ├── domain/            # Entities (Room, Reservation), TimeSlot, BusinessRules, DomainError
│   │   ├── ports/
│   │   │   ├── in/            # Input ports (use case interfaces)
│   │   │   └── out/           # Output ports (RoomRepository, ReservationRepository, Notifier, Clock)
│   │   └── services/          # Application services implementing input ports
│   ├── adapters/
│   │   ├── in/
│   │   │   └── http/          # Express REST API adapter (createApp.ts)
│   │   └── out/
│   │       ├── clock/         # SystemClock, FixedClock
│   │       ├── notifier/      # ConsoleNotifier, FileNotifier
│   │       └── persistence/   # InMemory* and File* repositories
│   └── config/                # Composition root (container.ts, main.ts)
├── tests/
│   ├── unit/                  # Core unit tests using InMemory* & FixedClock
│   └── integration/           # File persistence & HTTP REST API integration tests
├── docs/
│   └── hexagonal-architecture.md
├── .github/workflows/ci.yml
├── .dependency-cruiser.cjs
├── eslint.config.js
├── .prettierrc
├── tsconfig.json
└── README.md
```

---

## Hexagonal Architecture Diagram

```mermaid
flowchart LR
  HTTP["Driving Adapter: HTTP REST API (Express)"] --> InPorts["Input Ports (Use Cases)"]
  InPorts --> Core["Core Services & Domain Rules"]
  Core --> OutPorts["Output Ports (Repository, Notifier, Clock)"]
  OutAdapters["Driven Adapters: InMemory/File Repo, Console/File Notifier, System/Fixed Clock"] -. implements .-> OutPorts
```
