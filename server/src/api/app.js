import express from 'express';
import { z } from 'zod';
import { triageWithFallback } from '../triage/agent.js';
import { triageBaseline } from '../triage/baseline.js';
import { triageRag } from '../triage/rag.js';
import { proposeFollowUp } from '../tracker/intake.js';
import { TrackerError } from '../tracker/tracker.js';
import { localOnly } from './guard.js';

const VARIANTS = { baseline: triageBaseline, rag: triageRag, agent: triageWithFallback };

const TriageRequest = z.object({
  ticket: z.string().trim().min(1, 'must not be empty').max(5000, 'must be at most 5000 characters'),
  variant: z.enum(['baseline', 'rag', 'agent']).default('agent'),
});

const sendError = (res, status, code, message, details = []) =>
  res.status(status).json({ ok: false, error: { code, message, details } });

/** The HTTP API. Its dependencies are passed in, so tests run without a model or a network. */
export function createApp({ tracker, variants = VARIANTS, log = console.error }) {
  const app = express();
  app.use(localOnly);
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.post('/api/triage', async (req, res) => {
    const request = TriageRequest.safeParse(req.body ?? {});
    if (!request.success) {
      const details = request.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`);
      return sendError(res, 400, 'bad_request', 'Invalid request.', details);
    }
    const { ticket, variant } = request.data;
    const outcome = await variants[variant](ticket);
    if (!outcome.ok) {
      // 429: the daily quota is used up. 502: a service we depend on failed or answered badly.
      return res.status(outcome.error.code === 'quota_exceeded' ? 429 : 502).json(outcome);
    }
    res.json({ ...outcome, draft: proposeFollowUp(ticket, outcome, tracker) });
  });

  app.get('/api/drafts', (_req, res) => res.json({ ok: true, drafts: tracker.listDrafts() }));

  app.get('/api/drafts/:id', (req, res) => {
    const draft = tracker.getDraft(req.params.id);
    if (!draft) return sendError(res, 404, 'not_found', 'No draft with this ID.');
    res.json({ ok: true, draft });
  });

  // The operator's decision. The only route that creates a ticket.
  app.post('/api/drafts/:id/approve', (req, res) => res.json({ ok: true, ticket: tracker.approve(req.params.id) }));

  app.post('/api/drafts/:id/reject', (req, res) => res.json({ ok: true, draft: tracker.reject(req.params.id) }));

  app.get('/api/tickets', (_req, res) => res.json({ ok: true, tickets: tracker.listTickets() }));

  app.use((_req, res) => sendError(res, 404, 'not_found', 'No such endpoint.'));

  // Express recognizes an error handler by its four parameters.
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return sendError(res, 400, 'bad_request', 'The body is not valid JSON.');
    if (err.type === 'entity.too.large') return sendError(res, 413, 'bad_request', 'The body is too large.');
    if (err instanceof TrackerError) {
      return sendError(res, err.code === 'not_found' ? 404 : 409, err.code, err.message);
    }
    log(err);
    sendError(res, 500, 'internal_error', 'Something went wrong on the server.');
  });

  return app;
}
