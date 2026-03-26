import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import { config } from '../config.js';
import {
  formatProgram,
  formatProgramList,
  formatProgramActivities,
  formatProgramDisclosures,
  formatProgramBalance,
  formatHallOfFame,
} from '../utils/formatters.js';
import { handleToolError } from '../utils/errors.js';

function resolveOrgId(orgId?: string): string {
  const id = orgId || config.defaultOrgId;
  if (!id) {
    throw new Error(
      'Organization ID is required. Provide it as a parameter or set ISSUEHUNT_DEFAULT_ORG_ID in your environment.'
    );
  }
  return id;
}

export const getProgramTools = () => [
  {
    name: 'list_programs',
    description:
      'List all bug bounty and VDP programs for an organization. Returns program names, types (bounty/vdp), visibility (public/private), and activation status.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: 'The organization UUID. If omitted, uses ISSUEHUNT_DEFAULT_ORG_ID.',
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: z.string().uuid().optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const result = await issueHuntClient.listPrograms(orgId);
        return { content: [{ type: 'text' as const, text: formatProgramList(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_program',
    description:
      'Get detailed information about a specific bug bounty or VDP program. Includes scope groups, reward ranges, guidelines, and description in all languages.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: 'The organization UUID. If omitted, uses ISSUEHUNT_DEFAULT_ORG_ID.',
        },
        programId: {
          type: 'string',
          description: 'The program UUID to fetch details for.',
        },
      },
      required: ['programId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId, programId } = z
          .object({
            orgId: z.string().uuid().optional(),
            programId: z.string().uuid(),
          })
          .parse(args);
        const orgId = resolveOrgId(rawOrgId);
        // Fetch all programs and find the matching one (the list endpoint returns full details)
        const result = await issueHuntClient.listPrograms(orgId);
        const program = result.data.find((p) => p.id === programId);
        if (!program) {
          return {
            content: [
              {
                type: 'text' as const,
                text: `Program \`${programId}\` not found in organization \`${orgId}\`.`,
              },
            ],
          };
        }
        return { content: [{ type: 'text' as const, text: formatProgram(program) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_triage_programs',
    description:
      'List programs available in the triage queue for an organization. These are programs you have triage access to.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: 'The organization UUID. If omitted, uses ISSUEHUNT_DEFAULT_ORG_ID.',
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: z.string().uuid().optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const result = await issueHuntClient.listTriagePrograms(orgId);
        return { content: [{ type: 'text' as const, text: formatProgramList(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_program_activities',
    description:
      'List recent activities for a specific bug bounty program. Includes report submissions, state changes, and reward events.',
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
        const result = await issueHuntClient.listProgramActivities(programId);
        return { content: [{ type: 'text' as const, text: formatProgramActivities(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_program_hall_of_fame',
    description:
      'Get the hall of fame for a bug bounty program. Returns top researchers ranked by report count and rewards.',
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
        const result = await issueHuntClient.getProgramHof(programId);
        return { content: [{ type: 'text' as const, text: formatHallOfFame(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_program_disclosures',
    description:
      'List public disclosures for a bug bounty program. Returns disclosed vulnerability reports with their status.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        programId: {
          type: 'string',
          description: 'The program UUID.',
        },
        page: {
          type: 'number',
          description: 'Page number (default: 1).',
        },
        perPage: {
          type: 'number',
          description: 'Results per page (default: 20).',
        },
      },
      required: ['programId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { programId, page, perPage } = z.object({
          programId: z.string().uuid(),
          page: z.number().int().positive().optional(),
          perPage: z.number().int().positive().max(100).optional(),
        }).parse(args);
        const result = await issueHuntClient.listProgramDisclosures(programId, page, perPage);
        return { content: [{ type: 'text' as const, text: formatProgramDisclosures(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_program_balance',
    description:
      'Get the budget and remaining balance for a bug bounty program. Use this before awarding a reward to check available funds.',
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
        const balance = await issueHuntClient.getProgramBalance(programId);
        return { content: [{ type: 'text' as const, text: formatProgramBalance(balance) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },
];
