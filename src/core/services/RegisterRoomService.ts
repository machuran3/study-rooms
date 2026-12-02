import { ConflictError } from "../domain/DomainError.js";
import { Room } from "../domain/Room.js";
import { RegisterRoomInput, RegisterRoomUseCase } from "../ports/in/RegisterRoomUseCase.js";
import { RoomRepository } from "../ports/out/RoomRepository.js";

export class RegisterRoomService implements RegisterRoomUseCase {
  constructor(private readonly roomRepository: RoomRepository) {}

  public async execute(input: RegisterRoomInput): Promise<Room> {
    const room = Room.create({
      name: input.name,
      capacity: input.capacity,
    });

    const existing = await this.roomRepository.findByName(room.name);
    if (existing) {
      throw new ConflictError(`Ya existe una sala registrada con el nombre '${room.name}'.`);
    }

    await this.roomRepository.save(room);
    return room;
  }
}
