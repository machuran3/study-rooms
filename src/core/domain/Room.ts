import { ValidationError } from "./DomainError.js";

export interface RoomProps {
  id: string;
  name: string;
  capacity: number;
}

export class Room {
  public readonly id: string;
  public readonly name: string;
  public readonly capacity: number;

  private constructor(props: RoomProps) {
    this.id = props.id;
    this.name = props.name;
    this.capacity = props.capacity;
  }

  public static create(params: { id?: string; name: string; capacity: number }): Room {
    const trimmedName = params.name?.trim();
    if (!trimmedName) {
      throw new ValidationError("El nombre de la sala es obligatorio.");
    }

    if (!Number.isInteger(params.capacity) || params.capacity <= 0) {
      throw new ValidationError(
        "La capacidad de la sala debe ser un número entero mayor que cero.",
      );
    }

    return new Room({
      id: params.id ?? globalThis.crypto.randomUUID(),
      name: trimmedName,
      capacity: params.capacity,
    });
  }

  public static rehydrate(props: RoomProps): Room {
    return new Room(props);
  }
}
