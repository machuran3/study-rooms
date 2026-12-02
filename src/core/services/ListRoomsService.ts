import { Room } from "../domain/Room.js";
import { ListRoomsUseCase } from "../ports/in/ListRoomsUseCase.js";
import { RoomRepository } from "../ports/out/RoomRepository.js";

export class ListRoomsService implements ListRoomsUseCase {
  constructor(private readonly roomRepository: RoomRepository) {}

  public async execute(): Promise<Room[]> {
    return this.roomRepository.findAll();
  }
}
