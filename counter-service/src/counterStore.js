const { randomUUID } = require('crypto');

/**
 * CounterStore manages multiple, independently-tracked counters.
 * Each counter has a unique id and a unique name, and counters
 * never affect one another (Issue #2).
 */
class CounterStore {
  constructor() {
    // Map<id, { id, name, value }>
    this.countersById = new Map();
    // Map<normalized name, id> - enforces unique names, ignoring case and outer spaces
    this.idByName = new Map();
  }

  /**
   * Create a new counter with a unique name.
   * @param {string} name
   * @param {number} [startValue=0]
   * @returns {{id: string, name: string, value: number}}
   */
  createCounter(name, startValue = 0) {
    if (!name || typeof name !== 'string' || !name.trim()) {
      const err = new Error('Counter name is required');
      err.status = 400;
      throw err;
    }
    if (!Number.isFinite(startValue)) {
      const err = new Error('startValue must be a number');
      err.status = 400;
      throw err;
    }
    name = name.trim();
    if (this.idByName.has(name.toLowerCase())) {
      const err = new Error(`Counter with name "${name}" already exists`);
      err.status = 409;
      throw err;
    }

    const id = randomUUID();
    const counter = { id, name, value: startValue };
    this.countersById.set(id, counter);
    this.idByName.set(name.toLowerCase(), id);
    return { ...counter };
  }

  /** List all counters, each stored/returned independently. */
  listCounters() {
    return Array.from(this.countersById.values()).map((c) => ({ ...c }));
  }

  /** Get a single counter by id. */
  getCounter(id) {
    const counter = this.countersById.get(id);
    if (!counter) {
      const err = new Error(`Counter "${id}" not found`);
      err.status = 404;
      throw err;
    }
    return { ...counter };
  }

  /** Increment one counter by id; all other counters are untouched. */
  incrementCounter(id, amount = 1) {
    const counter = this.countersById.get(id);
    if (!counter) {
      const err = new Error(`Counter "${id}" not found`);
      err.status = 404;
      throw err;
    }
    if (!Number.isFinite(amount)) {
      const err = new Error('amount must be a number');
      err.status = 400;
      throw err;
    }
    counter.value += amount;
    return { ...counter };
  }

  /** Delete a counter by id. */
  deleteCounter(id) {
    const counter = this.countersById.get(id);
    if (!counter) {
      const err = new Error(`Counter "${id}" not found`);
      err.status = 404;
      throw err;
    }
    this.countersById.delete(id);
    this.idByName.delete(counter.name.toLowerCase());
    return true;
  }
}

module.exports = { CounterStore };
