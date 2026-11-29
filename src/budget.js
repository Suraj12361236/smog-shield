/** Caps AI calls per UTC day so a traffic spike or abuse can't run up an unbounded bill. */
export class DailyBudget {
  /** @param {number} cap  AI calls allowed per UTC day */
  constructor(cap) {
    this.cap = cap;
    this.day = "";
    this.used = 0;
  }
  /**
   * Uses one call if any are left today.
   * @param {Date} [now]
   * @returns {boolean} false when the day's budget is spent
   */
  take(now = new Date()) {
    const day = now.toISOString().slice(0, 10);
    if (day !== this.day) Object.assign(this, { day, used: 0 });
    if (this.used >= this.cap) return false;
    this.used++;
    return true;
  }
}
