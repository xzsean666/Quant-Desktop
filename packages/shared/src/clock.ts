export interface Clock {
  now(): Date;
  nowIso(): string;
}

export class SystemClock implements Clock {
  public now(): Date {
    return new Date();
  }

  public nowIso(): string {
    return new Date().toISOString();
  }
}

export class FixedClock implements Clock {
  private currentTime: Date;

  constructor(initialTime: Date | string = new Date('2026-08-11T00:00:00.000Z')) {
    this.currentTime = typeof initialTime === 'string' ? new Date(initialTime) : new Date(initialTime);
  }

  public now(): Date {
    return new Date(this.currentTime);
  }

  public nowIso(): string {
    return this.currentTime.toISOString();
  }

  public setTime(time: Date | string): void {
    this.currentTime = typeof time === 'string' ? new Date(time) : new Date(time);
  }

  public advanceSeconds(seconds: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + seconds * 1000);
  }

  public advanceMilliseconds(ms: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + ms);
  }
}
