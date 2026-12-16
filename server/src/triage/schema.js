import { z } from 'zod';

// A follow-up ticket proposal. It is only a draft: an operator decides whether it is saved.
export const FollowUpDraft = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  reason: z.string().min(1),
  evidence_ids: z.array(z.string()),
  account_id: z.string().nullable(),
  job_id: z.string().nullable(),
  elapsed_time: z.string().nullable(),
});

// The shape of the answer. This part is converted to JSON Schema and sent to the model.
export const TriageShape = z.object({
  status: z.enum(['recommend', 'needs_info', 'escalate']),
  summary: z.string().min(1),
  evidence_ids: z.array(z.string()),
  account_id: z.string().nullable(),
  next_action: z.string().nullable(),
  question: z.string().nullable(),
  follow_up_draft: FollowUpDraft.nullable(),
});

// Shape plus the rules that depend on the status. This is what our code validates against.
export const TriageResult = TriageShape.superRefine((result, ctx) => {
  const require = (condition, field, message) => {
    if (!condition) ctx.addIssue({ code: 'custom', path: [field], message });
  };
  const { status, next_action, question, follow_up_draft } = result;

  if (status === 'recommend') {
    require(next_action?.trim(), 'next_action', 'recommend requires a next_action');
  }
  if (status === 'needs_info') {
    require(question?.trim(), 'question', 'needs_info requires a question');
  }
  if (status === 'escalate') {
    require(follow_up_draft, 'follow_up_draft', 'escalate requires a follow_up_draft');
  } else {
    require(!follow_up_draft, 'follow_up_draft', 'only escalate may include a follow_up_draft');
  }
});

export const triageJsonSchema = z.toJSONSchema(TriageShape);
