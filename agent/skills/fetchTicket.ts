/**
 * fetchTicket skill – fetches ticket details from Jira, ADO, or accepts manual input.
 */
import axios from 'axios';
import type { TicketDetails } from '../types';

export async function fetchTicket(ticketId: string): Promise<TicketDetails> {
  const jiraBase = process.env.JIRA_BASE_URL?.trim();
  const jiraToken = process.env.JIRA_API_TOKEN?.trim();
  const jiraUser = process.env.JIRA_USER_EMAIL?.trim();

  const adoOrg = process.env.ADO_ORG?.trim();
  const adoProject = process.env.ADO_PROJECT?.trim();
  const adoToken = process.env.ADO_PAT?.trim();

  // ── Try Jira ─────────────────────────────────────────────────────────────
  if (jiraBase && jiraToken && jiraUser) {
    const url = `${jiraBase}/rest/api/3/issue/${ticketId}`;
    const response = await axios.get(url, {
      auth: { username: jiraUser, password: jiraToken },
    });
    const fields = response.data.fields;
    const ac: string[] = extractJiraAC(fields.description);
    return {
      id: ticketId,
      title: fields.summary,
      description: fields.description?.content?.[0]?.content?.[0]?.text ?? '',
      acceptanceCriteria: ac,
      labels: fields.labels ?? [],
      source: 'jira',
    };
  }

  // ── Try Azure DevOps ──────────────────────────────────────────────────────
  if (adoOrg && adoProject && adoToken) {
    const id = ticketId.replace(/\D/g, '');
    const url = `https://dev.azure.com/${adoOrg}/${adoProject}/_apis/wit/workitems/${id}?api-version=7.0`;
    const response = await axios.get(url, {
      headers: { Authorization: `Basic ${Buffer.from(`:${adoToken}`).toString('base64')}` },
    });
    const fields = response.data.fields;
    const description: string = fields['System.Description'] ?? '';
    const ac: string[] = extractHtmlAC(description);
    return {
      id: ticketId,
      title: fields['System.Title'],
      description,
      acceptanceCriteria: ac,
      labels: [],
      source: 'ado',
    };
  }

  // ── Fallback: manual stub ─────────────────────────────────────────────────
  return {
    id: ticketId,
    title: `Manual ticket: ${ticketId}`,
    description: 'No ticket source configured. Using manual stub.',
    acceptanceCriteria: ['Feature works as described in the ticket'],
    labels: [],
    source: 'manual',
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function extractJiraAC(description: unknown): string[] {
  if (!description || typeof description !== 'object') return [];
  try {
    const doc = description as { content?: { content?: { text?: string }[] }[] };
    const texts: string[] = [];
    for (const block of doc.content ?? []) {
      for (const inline of block.content ?? []) {
        if (inline.text) texts.push(inline.text);
      }
    }
    return texts.filter((t) => t.toLowerCase().includes('given') || t.startsWith('-') || t.startsWith('•'));
  } catch {
    return [];
  }
}

function extractHtmlAC(html: string): string[] {
  return html
    .replace(/<[^>]+>/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}
