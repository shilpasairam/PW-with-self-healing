/**
 * planTest skill – generates a structured JSON test plan from a ticket.
 */
import { complete, stripCodeFences } from '../aiClient';
import { plannerPrompt } from '../prompts/plannerPrompt';
import type { TicketDetails, TestPlan, GeneratedFile } from '../types';

export async function planTest(ticket: TicketDetails): Promise<{ plan: TestPlan; file: GeneratedFile }> {
  const raw = await complete(
    plannerPrompt,
    JSON.stringify({
      ticketId: ticket.id,
      title: ticket.title,
      description: ticket.description,
      acceptanceCriteria: ticket.acceptanceCriteria,
    }),
  );

  const cleaned = stripCodeFences(raw);
  const plan: TestPlan = JSON.parse(cleaned);
  plan.generatedAt = new Date().toISOString();

  const safeId = ticket.id.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return {
    plan,
    file: {
      path: `tests/plans/${safeId}-plan.json`,
      content: JSON.stringify(plan, null, 2),
      category: 'plan',
    },
  };
}
