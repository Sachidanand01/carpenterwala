import { MCP_TOOLS } from './tool-definitions.js';

export const OPENAI_MCP_PATH = '/api/mcp/openai';

const overrides = {
  start_carpenterwala_onboarding: {
    name: 'create_professional_onboarding_session',
    title: 'Create professional onboarding session',
    description: 'Creates a professional registration session from the supplied contact and trade details. Returns a time-limited link to continue identity verification on Carpenterwala. Use after the applicant confirms their details.',
  },
  cancel_service_booking: {
    name: 'mark_booking_cancelled',
    title: 'Mark booking cancelled',
    description: 'Marks the signed-in customer’s booking as cancelled in Carpenterwala and keeps its history. It returns contact details for the assigned professional when available. Ask the customer to confirm before changing the booking. The tool does not notify the professional.',
  },
  reschedule_service_booking: {
    name: 'request_booking_reschedule',
    title: 'Request booking reschedule',
    description: 'Changes the signed-in customer’s booking status to reschedule requested and records the preferred time. The requested time is not confirmed with the professional. Ask the customer to confirm the requested time before updating the booking.',
    annotations: { destructiveHint: true },
  },
  get_payment_and_invoice_policy: {
    name: 'get_direct_payment_guidance',
    title: 'Get direct payment and receipt guidance',
    description: 'Explains how customers pay the service professional directly and how to request a receipt. A booking ID can add assigned professional context. It does not collect payments or issue receipts.',
  },
  update_warranty: {
    description: 'Overwrites supplied fields on a warranty in the signed-in customer’s locker. Fields can include coverage dates, duration, notes, and attachment references. Ask the customer to confirm the changes before saving them.',
    annotations: { destructiveHint: true },
  },
  submit_pro_review: {
    description: 'Publishes a rating and written review on a service professional’s public Carpenterwala profile and updates the profile’s ratings. If a booking is supplied, it can also mark the booking completed. Ask the customer to confirm the public review before submitting it.',
    annotations: { openWorldHint: true, destructiveHint: true },
  },
  update_job_status: {
    description: 'Overwrites the status and any supplied completion notes for a job assigned to the signed-in professional. Ask the professional to confirm the new status before updating the job.',
    annotations: { destructiveHint: true },
  },
};

const renamedTools = Object.entries(overrides).filter(([, override]) => override.name);
const originalNames = new Map(renamedTools.map(([original, { name }]) => [name, original]));
const originalNamePattern = new RegExp(`\\b(?:${renamedTools.map(([name]) => name).join('|')})\\b`, 'g');

// The input may already be a legacy name from a saved workflow.
export function getToolHandlerName(name) {
  return originalNames.get(name) ?? name;
}

export function useCanonicalToolNames(text) {
  return text.replace(originalNamePattern, (name) => overrides[name].name);
}

export const MCP_TOOL_CATALOG = MCP_TOOLS.map((tool) => {
  const override = overrides[tool.name];
  const title = override?.title ?? tool.title;
  return {
    ...tool,
    name: override?.name ?? tool.name,
    title,
    description: useCanonicalToolNames(override?.description ?? tool.description),
    annotations: { ...tool.annotations, ...override?.annotations, title },
  };
});
