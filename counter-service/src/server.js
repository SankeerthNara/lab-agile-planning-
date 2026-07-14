const express = require('express');
const { CounterStore } = require('./counterStore');

function createApp() {
  const app = express();
  app.use(express.json());

  const store = new CounterStore();

  // Create a new counter -> unique id + unique name
  app.post('/counters', (req, res, next) => {
    try {
      const { name, startValue } = req.body || {};
      const counter = store.createCounter(name, startValue ?? 0);
      res.status(201).json(counter);
    } catch (err) {
      next(err);
    }
  });

  // List all counters (each stored/returned independently)
  app.get('/counters', (req, res) => {
    res.json(store.listCounters());
  });

  // View a single counter
  app.get('/counters/:id', (req, res, next) => {
    try {
      res.json(store.getCounter(req.params.id));
    } catch (err) {
      next(err);
    }
  });

  // Increment a single counter (does not affect others)
  app.post('/counters/:id/increment', (req, res, next) => {
    try {
      const amount = req.body && typeof req.body.amount === 'number' ? req.body.amount : 1;
      res.json(store.incrementCounter(req.params.id, amount));
    } catch (err) {
      next(err);
    }
  });

  // Delete a counter
  app.delete('/counters/:id', (req, res, next) => {
    try {
      store.deleteCounter(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Centralized error handler
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Internal server error' });
  });

  return { app, store };
}

if (require.main === module) {
  const { app } = createApp();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Counter service listening on port ${PORT}`);
  });
}

module.exports = { createApp };
