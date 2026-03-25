import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import { config } from '../config.js';
import { formatProgram, formatProgramList } from '../utils/formatters.js';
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
];
