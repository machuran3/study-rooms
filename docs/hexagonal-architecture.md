# Hexagonal Architecture Diagram

```mermaid
flowchart LR
  subgraph Driving["Driving Adapters (Primary)"]
    HTTP["HTTP REST API\n(Express: createApp.ts)"]
  end

  subgraph Core["Hexagonal Core (Domain & Application)"]
    subgraph InPorts["Input Ports (Use Cases)"]
      IP1["RegisterRoomUseCase"]
      IP2["ListRoomsUseCase"]
      IP3["ReserveRoomUseCase"]
      IP4["CancelReservationUseCase"]
      IP5["GetRoomAgendaUseCase"]
    end

    subgraph Services["Application Services & Domain"]
      SVC["RegisterRoomService\nListRoomsService\nReserveRoomService\nCancelReservationService\nGetRoomAgendaService"]
      DOM["Room | Reservation | TimeSlot\nBusinessRules | DomainError"]
    end

    subgraph OutPorts["Output Ports"]
      OP1["RoomRepository"]
      OP2["ReservationRepository"]
      OP3["Notifier"]
      OP4["Clock"]
    end
  end

  subgraph Driven["Driven Adapters (Secondary)"]
    A1["InMemoryRoomRepository\nFileRoomRepository"]
    A2["InMemoryReservationRepository\nFileReservationRepository"]
    A3["ConsoleNotifier\nFileNotifier"]
    A4["SystemClock\nFixedClock"]
  end

  HTTP --> InPorts
  InPorts --> Services
  Services --> DOM
  Services --> OutPorts
  A1 -. implements .-> OP1
  A2 -. implements .-> OP2
  A3 -. implements .-> OP3
  A4 -. implements .-> OP4
```
