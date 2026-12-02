import { Clock } from "../../../core/ports/out/Clock.js";

export class SystemClock implements Clock {
  public now(): Date {
    return new Date();
  }
}
