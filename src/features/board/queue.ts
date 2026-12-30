// A small, bounded queue keeps the browser responsive on lower-memory devices.
export class RunQueue {
  private active = 0;
  private jobs = new Map<string, AbortController>();
  private waiting: { id: string; execute: (signal: AbortSignal) => Promise<void> }[] = [];
  private report: (ids: string[]) => void;
  private limit: number;
  constructor(report: (ids: string[]) => void, limit = 2) {
    this.report = report;
    this.limit = limit;
  }
  enqueue(id: string, execute: (signal: AbortSignal) => Promise<void>) {
    if (this.jobs.has(id)) return;
    this.jobs.set(id, new AbortController());
    this.waiting.push({ id, execute });
    this.report([...this.jobs.keys()]);
    this.pump();
  }
  private pump() {
    while (this.active < this.limit && this.waiting.length) {
      const job = this.waiting.shift()!;
      const current = this.jobs.get(job.id);
      if (!current) continue;
      this.active++;
      void job.execute(current.signal).finally(() => {
        this.active--;
        this.jobs.delete(job.id);
        this.report([...this.jobs.keys()]);
        this.pump();
      });
    }
  }
  stop(id: string) {
    if (this.waiting.some((j) => j.id === id)) {
      this.waiting = this.waiting.filter((j) => j.id !== id);
      this.jobs.delete(id);
      this.report([...this.jobs.keys()]);
    } else this.jobs.get(id)?.abort();
  }
  cancelAll() {
    for (const id of this.jobs.keys()) this.stop(id);
  }
}
