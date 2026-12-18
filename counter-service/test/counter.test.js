const test = require('node:test');
const assert = require('node:assert/strict');
const { CounterStore } = require('../src/counterStore');
const { createApp } = require('../src/server');

// Acceptance Criteria:
// Given the counter service is running
// When a user creates more than one counter
// Then each counter should be stored separately
test('AC: creating multiple counters stores each one separately', () => {
  const store = new CounterStore();

  const a = store.createCounter('counter-a');
  const b = store.createCounter('counter-b');

  assert.notEqual(a.id, b.id, 'each counter must have a unique ID');
  assert.equal(store.listCounters().length, 2);

  // incrementing one must not affect the other
  store.incrementCounter(a.id, 5);
  const refreshedA = store.getCounter(a.id);
  const refreshedB = store.getCounter(b.id);

  assert.equal(refreshedA.value, 5);
  assert.equal(refreshedB.value, 0, 'other counters must be unaffected');
});

test('counter names must be unique', () => {
  const store = new CounterStore();
  store.createCounter('duplicate');
  assert.throws(() => store.createCounter('duplicate'), /already exists/);
});

test('creating a counter without a name is rejected', () => {
  const store = new CounterStore();
  assert.throws(() => store.createCounter(''), /required/);
});

test('users can view a specific counter by id', () => {
  const store = new CounterStore();
  const c = store.createCounter('viewable');
  const fetched = store.getCounter(c.id);
  assert.equal(fetched.name, 'viewable');
});

test('incrementing an unknown counter throws a 404-style error', () => {
  const store = new CounterStore();
  assert.throws(() => store.incrementCounter('nonexistent-id'), /not found/);
});

test('deleting a counter removes it without affecting others', () => {
  const store = new CounterStore();
  const a = store.createCounter('to-delete');
  const b = store.createCounter('to-keep');

  store.deleteCounter(a.id);

  assert.equal(store.listCounters().length, 1);
  assert.equal(store.getCounter(b.id).name, 'to-keep');
});

test('counter names are compared without case or surrounding spaces', () => {
  const store = new CounterStore();
  const c = store.createCounter(' Counter ');
  assert.equal(c.name, 'Counter');
  assert.throws(() => store.createCounter('counter'), /already exists/);
  store.deleteCounter(c.id);
  store.createCounter('counter'); // the name is free again
});

test('a startValue or amount that is not a number is rejected', () => {
  const store = new CounterStore();
  assert.throws(() => store.createCounter('a', '5'), { status: 400 });
  assert.throws(() => store.createCounter('a', NaN), { status: 400 });
  const c = store.createCounter('a');
  assert.throws(() => store.incrementCounter(c.id, '5'), { status: 400 });
  assert.equal(store.getCounter(c.id).value, 0);
});

test('POST increment returns 400 for an invalid amount and defaults to 1 when omitted', async (t) => {
  const { app, store } = createApp();
  const server = app.listen(0);
  t.after(() => server.close());
  const c = store.createCounter('http');
  const post = (body) =>
    fetch(`http://localhost:${server.address().port}/counters/${c.id}/increment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  assert.equal((await post({ amount: 'abc' })).status, 400);
  assert.equal((await post({ amount: null })).status, 400);
  assert.equal((await (await post({})).json()).value, 1);
});
