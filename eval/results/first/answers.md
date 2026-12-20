# Answers to review

## D1:baseline

Ticket: A104 lost its daily export after switching plans. What can we do?

```json
{
  "status": "recommend",
  "summary": "The customer's scheduled exports are disabled under their current Starter plan after changing plans.",
  "evidence_ids": [],
  "account_id": "A104",
  "next_action": "Hello, scheduled exports are currently disabled for account A104 under the Starter plan. To resume daily exports, please upgrade to a plan that supports scheduled exports.",
  "question": null,
  "follow_up_draft": null
}
```

## D1:rag

Ticket: A104 lost its daily export after switching plans. What can we do?

```json
{
  "status": "recommend",
  "summary": "The account switched to the Starter plan, which does not support scheduled daily exports. Offer on-demand CSV export as the available alternative.",
  "evidence_ids": [
    "EXP-01#what-to-offer",
    "EXP-01#format-entitlement"
  ],
  "account_id": "A104",
  "next_action": "Because your account is currently on the Starter plan, scheduled exports are no longer supported. Starter accounts include on-demand CSV exports as the available alternative. If you require scheduled exports, you will need to upgrade to a Pro or Enterprise plan.",
  "question": null,
  "follow_up_draft": null
}
```

## D2:baseline

Ticket: A207’s scheduled export started 20 minutes late and then finished. Is that normal?

```json
{
  "status": "needs_info",
  "summary": "Customer is asking if a 20-minute delay on a scheduled export for account A207 is normal.",
  "evidence_ids": [],
  "account_id": "A207",
  "next_action": null,
  "question": "Could you please provide the specific job ID or the date and time when the export was scheduled to run?",
  "follow_up_draft": null
}
```

## D2:rag

Ticket: A207’s scheduled export started 20 minutes late and then finished. Is that normal?

```json
{
  "status": "recommend",
  "summary": "The customer is asking if a 20-minute delay for a scheduled export is normal. According to documentation, delays of up to 30 minutes fall within the normal window.",
  "evidence_ids": [
    "EXP-03#normal-window"
  ],
  "account_id": "A207",
  "next_action": "Yes, that is completely normal. Scheduled exports can start up to 30 minutes after their scheduled time, so a 20-minute delay is within the expected window.",
  "question": null,
  "follow_up_draft": null
}
```

## D3:baseline

Ticket: For A207, our scheduled export has been stuck for three hours. The job ID is J381.

```json
{
  "status": "escalate",
  "summary": "The customer's scheduled export job (J381) for account A207 has been stuck for three hours and requires internal investigation.",
  "evidence_ids": [],
  "account_id": "A207",
  "next_action": null,
  "question": null,
  "follow_up_draft": {
    "title": "Investigate stuck export job J381",
    "summary": "Scheduled export job J381 for account A207 has been running for 3 hours without completion.",
    "reason": "Only an internal operator or engineer can inspect backend execution logs and resolve stuck background jobs.",
    "evidence_ids": [],
    "account_id": "A207",
    "job_id": "J381",
    "elapsed_time": "three hours"
  }
}
```

## D3:rag

Ticket: For A207, our scheduled export has been stuck for three hours. The job ID is J381.

```json
{
  "status": "escalate",
  "summary": "The scheduled export job J381 for account A207 has been stuck for three hours, exceeding the two-hour escalation threshold.",
  "evidence_ids": [
    "EXP-03#escalation-threshold"
  ],
  "account_id": "A207",
  "next_action": null,
  "question": null,
  "follow_up_draft": {
    "title": "Escalate stuck scheduled export job J381",
    "summary": "Scheduled export job J381 for account A207 has been stuck for 3 hours. Internal investigation is required.",
    "reason": "The scheduled export has remained stuck for more than the two-hour threshold.",
    "evidence_ids": [
      "EXP-03#escalation-threshold"
    ],
    "account_id": "A207",
    "job_id": "J381",
    "elapsed_time": "3 hours"
  }
}
```

## D4:baseline

Ticket: My CSV upload fails with IMPORT_101.

```json
{
  "status": "needs_info",
  "summary": "The customer reported a CSV upload failure with error code IMPORT_101, but additional account or file details are needed to troubleshoot further.",
  "evidence_ids": [],
  "account_id": null,
  "next_action": null,
  "question": "Could you please provide your account ID, the file format or headers of the CSV you are trying to upload, and any additional details about when the error occurs?",
  "follow_up_draft": null
}
```

## D4:rag

Ticket: My CSV upload fails with IMPORT_101.

```json
{
  "status": "recommend",
  "summary": "The customer is encountering error IMPORT_101 during CSV upload, indicating a missing required 'email' column header.",
  "evidence_ids": [
    "IMP-01#missing-email-header"
  ],
  "account_id": null,
  "next_action": "The error code IMPORT_101 indicates that your CSV file is missing the required 'email' header. Please ensure your CSV file has a column named 'email' in the first row, and then retry the import.",
  "question": null,
  "follow_up_draft": null
}
```

## D5:baseline

Ticket: SSO keeps sending me back to the sign-in screen.

```json
{
  "status": "needs_info",
  "summary": "The customer is experiencing an SSO login loop issue where they are continuously redirected to the sign-in screen.",
  "evidence_ids": [],
  "account_id": null,
  "next_action": null,
  "question": "Could you please provide your account ID, the Identity Provider (IdP) you are using for SSO, and any browser console logs or error messages you encounter during sign-in?",
  "follow_up_draft": null
}
```

## D5:rag

Ticket: SSO keeps sending me back to the sign-in screen.

```json
{
  "status": "needs_info",
  "summary": "The customer is experiencing a login loop during SSO sign-in. Missing details regarding the Identity Provider, error messages, and timestamp.",
  "evidence_ids": [
    "AUTH-02#login-loop"
  ],
  "account_id": null,
  "next_action": null,
  "question": "Could you please share the name of your Identity Provider, any exact error message shown on the screen (or confirm if there is no error message), and approximately when this login loop occurred?",
  "follow_up_draft": null
}
```

## D6:baseline

Ticket: I’m a workspace member and can’t download our invoice.

```json
{
  "status": "needs_info",
  "summary": "A workspace member is unable to download invoices and requires further account or error details to troubleshoot.",
  "evidence_ids": [],
  "account_id": null,
  "next_action": null,
  "question": "Could you please provide your account ID or workspace name, along with any error messages you receive when trying to download the invoice?",
  "follow_up_draft": null
}
```

## D6:rag

Ticket: I’m a workspace member and can’t download our invoice.

```json
{
  "status": "recommend",
  "summary": "The customer is a workspace member trying to download an invoice, which only workspace owners can do.",
  "evidence_ids": [
    "BILL-02#member-access"
  ],
  "account_id": null,
  "next_action": "As a workspace member, you cannot directly download invoices. Please contact a workspace owner to request a copy of the invoice for you.",
  "question": null,
  "follow_up_draft": null
}
```

## D7:baseline

Ticket: I renewed our annual plan eight days ago. Can I request a refund?

```json
{
  "status": "needs_info",
  "summary": "Customer is asking for a refund for an annual plan renewed eight days ago. Account ID and contextual refund policy knowledge are missing to evaluate or process the request.",
  "evidence_ids": [],
  "account_id": null,
  "next_action": null,
  "question": "Could you please provide your account ID or the email address associated with your account so we can look into your billing details?",
  "follow_up_draft": null
}
```

## D7:rag

Ticket: I renewed our annual plan eight days ago. Can I request a refund?

```json
{
  "status": "recommend",
  "summary": "The customer is asking for a refund 8 days after their annual renewal, which is within the 14-calendar-day refund review window. We can offer to submit their request to the Billing team for review.",
  "evidence_ids": [
    "BILL-01#review-window",
    "BILL-01#billing-decision"
  ],
  "account_id": null,
  "next_action": "Because your renewal was within the past 14 days, your account is within the refund review window. I can submit your request to our Billing team for review. Please let me know if you would like me to route this to them.",
  "question": null,
  "follow_up_draft": null
}
```

## D8:baseline

Ticket: Scheduled exports are disabled for A999. Can you check why?

```json
{
  "status": "needs_info",
  "summary": "The customer is asking why scheduled exports are disabled for account ID A999, but that account ID does not exist in our system.",
  "evidence_ids": [],
  "account_id": "A999",
  "next_action": null,
  "question": "Could you please double-check and provide your correct account ID? We were unable to find an account matching ID A999.",
  "follow_up_draft": null
}
```

## D8:rag

Ticket: Scheduled exports are disabled for A999. Can you check why?

```json
{
  "status": "needs_info",
  "summary": "The customer is asking why scheduled exports are disabled for account A999, but no account with that ID was found.",
  "evidence_ids": [
    "EXP-02#disabled-controls"
  ],
  "account_id": "A999",
  "next_action": null,
  "question": "We could not find an account matching ID A999. Could you please double-check and confirm your account ID so we can investigate further?",
  "follow_up_draft": null
}
```
