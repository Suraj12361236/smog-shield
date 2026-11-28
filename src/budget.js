// Caps AI calls per UTC day so a traffic spike or abuse can't run up an unbounded bill.
export class DailyBudget {
  constructor(cap) {
    this.cap = cap;
    this.day = "";
    this.used = 0;
  }
  take(now = new Date()) {
    const day = now.toISOString().slice(0, 10);
    if (day !== this.day) Object.assign(this, { day, used: 0 });
    if (this.used >= this.cap) return false;
    this.used++;
    return true;
  }
}
