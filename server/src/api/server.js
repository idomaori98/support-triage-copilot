import { config } from '../config.js';
import { createTracker } from '../tracker/tracker.js';
import { createApp } from './app.js';

const app = createApp({ tracker: createTracker() });

// Local only: there is no login, so the API must not be reachable from the network.
export const server = app.listen(config.api.port, '127.0.0.1', (err) => {
  if (err) {
    console.error(`Could not start the API: ${err.message}`);
    process.exit(1);
  }
  console.log(`API listening on http://127.0.0.1:${config.api.port}`);
});
