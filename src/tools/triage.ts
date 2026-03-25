import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import {
  formatTriageReports,
  formatTriageStats,
  formatTriageSummary,
} from '../utils/formatters.js';
import { handleToolError } from '../utils/errors.js';
import type { TriageAction } from '../client/types.js';

const VALID_ACTIONS: TriageAction[] = [
  'triage',
  'appraise',
  'certify',
  'reevaluate',
  'remediate',
  'suspend',
  'review.informative',
  'review.resolved',
];

export const getTriageTools = () => [
  {
    name: 'list_triage_reports',
    description:
      'List vulnerability reports in the triage queue for a specific program. Supports filtering by action stage and sorting. ' +
      'Action stages: triage (needs initial review), appraise (needs reward assessment), certify (needs approval), ' +
      'reevaluate (under re-review), remediate (awaiting fix), suspend (suspended), ' +
      'review.informative (informational review), review.resolved (resolved review).',
    inputSchema: {
      type: 'object' as const,
      properties: {
        programId: {
          type: 'string',
          description: 'The program UUID to fetch triage reports for.',
        },
        action: {
          type: 'string',
          enum: VALID_ACTIONS,
          description: 'Filter by triage action stage.',
        },
        orderBy: {
          type: 'string',
          enum: ['lastActionAt', 'lastMessageAt'],
          description: 'Sort field (default: lastActionAt).',
        },
        order: {
          type: 'string',
          enum: ['asc', 'desc'],
          description: 'Sort direction (default: desc).',
        },
        lastActionBefore: {
          type: 'string',
          description: 'Filter to reports with last action before this ISO8601 datetime.',
        },
        page: {
          type: 'number',
          description: 'Page number (default: 1).',
        },
        perPage: {
          type: 'number',
          description: 'Results per page (default: 100).',
        },
      },
      required: ['programId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { programId, action, orderBy, order, lastActionBefore, page, perPage } = z
          .object({
            programId: z.string().uuid(),
            action: z.enum(VALID_ACTIONS as [TriageAction, ...TriageAction[]]).optional(),
            orderBy: z.enum(['lastActionAt', 'lastMessageAt']).optional(),
            order: z.enum(['asc', 'desc']).optional(),
            lastActionBefore: z.string().optional(),
            page: z.number().int().positive().optional(),
            perPage: z.number().int().positive().max(100).optional(),
          })
          .parse(args);
        const result = await issueHuntClient.listTriageReports(programId, {
          action,
          orderBy,
          order,
          lastActionBefore,
          page,
          perPage,
        });
        const header = `Total: ${result.total} | Page: ${result.page} of ${Math.ceil(result.total / result.perPage)}\n\n`;
        return { content: [{ type: 'text' as const, text: header + formatTriageReports(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_triage_stats',
    description:
      'Get triage statistics for a program over a date range. Returns counts and metrics for the triage workflow.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        programId: {
          type: 'string',
          description: 'The program UUID.',
        },
        rangeStart: {
          type: 'string',
          description: 'Start date for the stats range (ISO8601, e.g. 2025-01-01T00:00:00Z).',
        },
        rangeEnd: {
          type: 'string',
          description: 'End date for the stats range (ISO8601, e.g. 2025-12-31T23:59:59Z).',
        },
      },
      required: ['programId', 'rangeStart', 'rangeEnd'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { programId, rangeStart, rangeEnd } = z
          .object({
            programId: z.string().uuid(),
            rangeStart: z.string(),
            rangeEnd: z.string(),
          })
          .parse(args);
        const stats = await issueHuntClient.getTriageStats(programId, rangeStart, rangeEnd);
        return { content: [{ type: 'text' as const, text: formatTriageStats(stats) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_triage_summary',
    description:
      'Get a summary of the triage queue for a program. Returns counts per action stage to understand the current triage backlog.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        programId: {
          type: 'string',
          description: 'The program UUID.',
        },
      },
      required: ['programId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { programId } = z.object({ programId: z.string().uuid() }).parse(args);
        const summary = await issueHuntClient.getTriageSummary(programId);
        return { content: [{ type: 'text' as const, text: formatTriageSummary(summary) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },
];
