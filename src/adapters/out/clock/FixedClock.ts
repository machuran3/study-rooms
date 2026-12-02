import { Clock } from "../../../core/ports/out/Clock.js";

export class FixedClock implements Clock {
  private currentDate: Date;

  constructor(initialDate: Date | string) {
    this.currentDate = new Date(initialDate);
  }

  public now(): Date {
    return new Date(this.currentDate.getTime());
  }

  public setNow(newDate: Date | string): void {
    this.currentDate = new Date(newDate);
  }
}
