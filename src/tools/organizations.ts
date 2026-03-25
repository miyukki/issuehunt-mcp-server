import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import { config } from '../config.js';
import {
  formatOrganization,
  formatOrgStats,
  formatMembership,
  formatMemberList,
  formatActivities,
  formatOrgInvites,
  formatOrgRoles,
} from '../utils/formatters.js';
import { handleToolError } from '../utils/errors.js';

const OrgIdSchema = z
  .string()
  .uuid()
  .describe('The organization UUID. If omitted, uses ISSUEHUNT_DEFAULT_ORG_ID from config.');

function resolveOrgId(orgId?: string): string {
  const id = orgId || config.defaultOrgId;
  if (!id) {
    throw new Error(
      'Organization ID is required. Provide it as a parameter or set ISSUEHUNT_DEFAULT_ORG_ID in your environment.'
    );
  }
  return id;
}

export const getOrganizationTools = () => [
  {
    name: 'list_organizations',
    description:
      'List all organizations where you are a member on IssueHunt. Returns organization IDs, names, and bounty approval status.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
    handler: async (_args: Record<string, unknown>) => {
      try {
        const result = await issueHuntClient.listOrganizations(true);
        const orgs = result.data;
        if (orgs.length === 0) {
          return { content: [{ type: 'text' as const, text: 'You are not a member of any organizations.' }] };
        }
        const text = [
          `# Your Organizations (${orgs.length})`,
          '',
          ...orgs.map(
            (o) =>
              `- **${o.name}** — ID: \`${o.id}\`${o.bountyApproved ? ' — Bounty Approved' : ''}`
          ),
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_organization',
    description:
      'Get detailed information about a specific organization, including stats. Combine org details with stats in a single call.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const [org, stats] = await Promise.all([
          issueHuntClient.getOrganization(orgId),
          issueHuntClient.getOrgStats(orgId),
        ]);
        return { content: [{ type: 'text' as const, text: formatOrganization(org, stats) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_org_stats',
    description:
      'Get statistics for an organization: number of reports created/closed/rewarded, total messages, and total reward amount paid.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const stats = await issueHuntClient.getOrgStats(orgId);
        return { content: [{ type: 'text' as const, text: formatOrgStats(orgId, stats) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'get_my_membership',
    description:
      'Get your membership details for a specific organization, including your roles.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const membership = await issueHuntClient.getMyMembership(orgId);
        return { content: [{ type: 'text' as const, text: formatMembership(membership) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_members',
    description:
      'List all members of an organization, including their roles and join dates.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const result = await issueHuntClient.listMembers(orgId);
        return { content: [{ type: 'text' as const, text: formatMemberList(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_org_activities',
    description:
      'List recent activities for an organization. Activities include report submissions, state changes, reward events, and more. Returns up to 300 most recent events.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const result = await issueHuntClient.listOrgActivities(orgId);
        return { content: [{ type: 'text' as const, text: formatActivities(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_org_invites',
    description:
      'List pending membership invitations for an organization. Shows invitee email, assigned roles, and expiration dates.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const result = await issueHuntClient.listOrgInvites(orgId);
        return { content: [{ type: 'text' as const, text: formatOrgInvites(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'list_org_roles',
    description:
      'List available roles in an organization (e.g., member, admin). Useful for understanding role names before inviting new members.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        orgId: {
          type: 'string',
          description: OrgIdSchema.description,
        },
      },
      required: [],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { orgId: rawOrgId } = z.object({ orgId: OrgIdSchema.optional() }).parse(args);
        const orgId = resolveOrgId(rawOrgId);
        const result = await issueHuntClient.listOrgRoles(orgId);
        return { content: [{ type: 'text' as const, text: formatOrgRoles(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },
];
