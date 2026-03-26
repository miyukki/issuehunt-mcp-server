import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import { config } from '../config.js';
import {
  formatReport,
  formatReportList,
  formatActivities,
  formatNotes,
  formatDisclosure,
} from '../utils/formatters.js';
import { handleToolError } from '../utils/errors.js';
import type { ReportState, ReportSeverity } from '../client/types.js';

function resolveOrgId(orgId?: string): string {
  const id = orgId || config.defaultOrgId;
  if (!id) {
    throw new Error(
      'Organization ID is required. Provide it as a parameter or set ISSUEHUNT_DEFAULT_ORG_ID in your environment.'
    );
  }
  return id;
}

const VALID_STATES: ReportState[] = [
  'new',
  'triaged',
  'resolved',
  'not_applicable',
  'duplicate',
  'out_of_scope',
  'informational',
  'not_reproducible',
  'unresolved',
];

const VALID_SEVERITIES: ReportSeverity[] = [
  'informational',
  'low',
  'medium',
  'high',
  'critical',
];

export const getReportTools = () => [
  {
    name: 'list_reports',
    description:
      'List vulnerability reports for an organization. Supports rich filtering by state, criticality, program, free-text search, date range, and sorting. ' +
      'States: new, triaged, resolved, not_applicable, duplicate, out_of_scope, informational, not_reproducible, unresolved. ' +
      'Criticality: informational, low, medium, high, critical. ' +
      'Sort options: comment (by latest comment).',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: 'The organization UUID. If omitted, uses ISSUEHUNT_DEFAULT_ORG_ID.',
        },
        programId: {
          type: 'string',
          description: 'Filter by program UUID.',
        },
        state: {
          type: 'string',
          enum: VALID_STATES,
          description: 'Filter by report state.',
        },
        criticality: {
          type: 'string',
          enum: VALID_SEVERITIES,
          description: 'Filter by criticality (severity) level.',
        },
        search: {
          type: 'string',
          description: 'Free-text search query to filter reports by title or content.',
        },
        sort: {
          type: 'string',
          description: 'Sort field. Use "comment" to sort by latest comment date.',
        },
        after: {
          type: 'string',
          description: 'Filter to reports submitted after this ISO8601 datetime (e.g. 2025-01-01T00:00:00Z).',
        },
        before: {
          type: 'string',
          description: 'Filter to reports submitted before this ISO8601 datetime (e.g. 2025-12-31T23:59:59Z).',
        },
        page: {
          type: 'number',
          description: 'Page number (default: 1).',
        },
        perPage: {
          type: 'number',
          description: 'Number of reports per page (default: 50, max: 100).',
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const parsed = z
          .object({
            orgId: z.string().uuid().optional(),
            programId: z.string().uuid().optional(),
            state: z.enum(VALID_STATES as [ReportState, ...ReportState[]]).optional(),
            criticality: z.enum(VALID_SEVERITIES as [ReportSeverity, ...ReportSeverity[]]).optional(),
            search: z.string().optional(),
            sort: z.string().optional(),
            after: z.string().optional(),
            before: z.string().optional(),
            page: z.number().int().positive().optional(),
            perPage: z.number().int().positive().max(100).optional(),
          })
          .parse(args);

        const orgId = resolveOrgId(parsed.orgId);
        const result = await issueHuntClient.listReports({
          orgId,
          programId: parsed.programId,
          state: parsed.state,
          criticality: parsed.criticality,
          search: parsed.search,
          sort: parsed.sort,
          after: parsed.after,
          before: parsed.before,
          page: parsed.page,
          perPage: parsed.perPage,
        });

        const headerLine = `Showing page ${result.page} of ${Math.ceil(result.total / result.perPage)} (${result.total} total reports)`;
        const text = `${headerLine}\n\n${formatReportList(result.data)}`;
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_report',
    description:
      'Get detailed information about a specific vulnerability report, including metadata, scope, assessment, and the initial report content.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to fetch.',
        },
      },
      required: ['reportId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId } = z.object({ reportId: z.string().uuid() }).parse(args);
        const report = await issueHuntClient.getReport(reportId);
        return { content: [{ type: 'text' as const, text: formatReport(report) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_report_activities',
    description:
      'Get the activity timeline for a specific report. Activities include state changes, reward events, and other significant actions.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID.',
        },
      },
      required: ['reportId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId } = z.object({ reportId: z.string().uuid() }).parse(args);
        const result = await issueHuntClient.getReportActivities(reportId);
        return { content: [{ type: 'text' as const, text: formatActivities(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_report_notes',
    description:
      'Get internal notes for a specific report. Notes are visible only to organization members, not to the researcher.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID.',
        },
      },
      required: ['reportId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId } = z.object({ reportId: z.string().uuid() }).parse(args);
        const result = await issueHuntClient.getReportNotes(reportId);
        return { content: [{ type: 'text' as const, text: formatNotes(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'update_report_state',
    description:
      'Update the state of a vulnerability report. ' +
      'Valid states: new (initial state), triaged (accepted for investigation), resolved (fix deployed), ' +
      'not_applicable (not a valid vulnerability), duplicate (already reported), ' +
      'out_of_scope (outside program scope), informational (no security impact), ' +
      'not_reproducible (cannot reproduce), unresolved (acknowledged but not yet fixed).',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to update.',
        },
        state: {
          type: 'string',
          enum: VALID_STATES,
          description: 'The new state for the report.',
        },
      },
      required: ['reportId', 'state'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId, state } = z
          .object({
            reportId: z.string().uuid(),
            state: z.enum(VALID_STATES as [ReportState, ...ReportState[]]),
          })
          .parse(args);
        const report = await issueHuntClient.updateReportState(reportId, state);
        const text = [
          `# Report State Updated`,
          `- **Report:** #${report.metadata.number} — ${report.metadata.title}`,
          `- **New State:** ${report.metadata.state}`,
          `- **Severity:** ${report.assessment.severity}`,
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'update_report_severity',
    description:
      'Update the severity assessment of a vulnerability report. ' +
      'Valid severities: informational, low, medium, high, critical.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to update.',
        },
        severity: {
          type: 'string',
          enum: VALID_SEVERITIES,
          description: 'The new severity level for the report.',
        },
      },
      required: ['reportId', 'severity'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId, severity } = z
          .object({
            reportId: z.string().uuid(),
            severity: z.enum(VALID_SEVERITIES as [ReportSeverity, ...ReportSeverity[]]),
          })
          .parse(args);
        const report = await issueHuntClient.updateReportSeverity(reportId, severity);
        const text = [
          `# Report Severity Updated`,
          `- **Report:** #${report.metadata.number} — ${report.metadata.title}`,
          `- **New Severity:** ${report.assessment.severity}`,
          `- **State:** ${report.metadata.state}`,
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'add_internal_note',
    description:
      'Add an internal note to a vulnerability report. Internal notes are only visible to organization members and are not shown to the researcher. Use for triaging notes, internal discussions, or tracking investigation progress.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to add the note to.',
        },
        content: {
          type: 'string',
          description: 'The note content. Supports Markdown formatting.',
        },
      },
      required: ['reportId', 'content'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId, content } = z
          .object({
            reportId: z.string().uuid(),
            content: z.string().min(1),
          })
          .parse(args);
        const note = await issueHuntClient.addInternalNote(reportId, content);
        const text = [
          `# Internal Note Added`,
          `- **Report ID:** ${reportId}`,
          `- **Note ID:** ${note.id}`,
          `- **Created:** ${new Date(note.createdAt).toLocaleString()}`,
          '',
          '## Note Content',
          note.content,
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'award_reward',
    description:
      'Award a monetary reward to a researcher for a vulnerability report. ' +
      'Use get_program_balance first to verify sufficient funds are available. ' +
      'The amount is in the smallest currency unit (e.g. 30000 = ¥30,000 in JPY).',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to award the reward for.',
        },
        amount: {
          type: 'number',
          description: 'Reward amount in the smallest currency unit (e.g. 30000 = ¥30,000).',
        },
        description: {
          type: 'string',
          description: 'Optional description or reason for the reward.',
        },
      },
      required: ['reportId', 'amount'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId, amount, description } = z
          .object({
            reportId: z.string().uuid(),
            amount: z.number().int().positive(),
            description: z.string().default(''),
          })
          .parse(args);
        const reward = await issueHuntClient.awardReward(reportId, amount, description);
        const text = [
          `# Reward Awarded`,
          `- **Report ID:** ${reportId}`,
          `- **Amount:** ¥${reward.amount.toLocaleString()}`,
          ...(description ? [`- **Description:** ${description}`] : []),
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_report_disclosure',
    description:
      'Get disclosure status for a vulnerability report. Shows whether the report has been publicly disclosed and any pending disclosure requests from the researcher.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID.',
        },
      },
      required: ['reportId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId } = z.object({ reportId: z.string().uuid() }).parse(args);
        const [disclosure, request] = await Promise.all([
          issueHuntClient.getReportDisclosure(reportId),
          issueHuntClient.getReportDisclosureRequest(reportId),
        ]);
        return { content: [{ type: 'text' as const, text: formatDisclosure(disclosure, request) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },
];
