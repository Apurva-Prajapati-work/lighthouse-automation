export class AuditConcurrencyLimiter {
  private inFlight = 0;

  constructor(private readonly maxConcurrent: number) {}

  tryAcquire(): boolean {
    if (this.inFlight >= this.maxConcurrent) {
      return false;
    }

    this.inFlight += 1;
    return true;
  }

  release(): void {
    this.inFlight = Math.max(0, this.inFlight - 1);
  }
}