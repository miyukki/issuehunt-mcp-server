import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';
import { issueHuntClient } from '../client/issuehunt.js';
import { config } from '../config.js';
import {
  formatOrganization,
  formatOrgStats,
  formatReportList,
  formatProgramList,
} from '../utils/formatters.js';
import {
  isReportResource,
  handleReportResource,
  getReportResourceTemplates,
} from './reports.js';
import {
  isProgramsListResource,
  handleProgramsListResource,
  getProgramResourceTemplates,
} from './programs.js';

export interface ResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

export interface ResourceTemplateDefinition {
  uriTemplate: string;
  name: string;
  description: string;
  mimeType: string;
}

// URI patterns
const ORG_LIST_URI = 'issuehunt://organizations';
const ORG_DETAIL_PATTERN = /^issuehunt:\/\/organizations\/([0-9a-f-]+)$/;
const ORG_REPORTS_PATTERN = /^issuehunt:\/\/organizations\/([0-9a-f-]+)\/reports$/;
const ORG_PROGRAMS_PATTERN = /^issuehunt:\/\/organizations\/([0-9a-f-]+)\/programs$/;
const ORG_STATS_PATTERN = /^issuehunt:\/\/organizations\/([0-9a-f-]+)\/stats$/;

export function getResourceTemplates(): ResourceTemplateDefinition[] {
  return [
    {
      uriTemplate: 'issuehunt://organizations',
      name: 'IssueHunt Organizations',
      description: 'List of all organizations you are a member of.',
      mimeType: 'text/plain',
    },
    {
      uriTemplate: 'issuehunt://organizations/{orgId}',
      name: 'IssueHunt Organization Detail',
      description: 'Detailed information about a specific organization. Replace {orgId} with the organization UUID.',
      mimeType: 'text/plain',
    },
    {
      uriTemplate: 'issuehunt://organizations/{orgId}/programs',
      name: 'IssueHunt Programs',
      description: 'List of programs for an organization. Replace {orgId} with the organization UUID.',
      mimeType: 'text/plain',
    },
    {
      uriTemplate: 'issuehunt://organizations/{orgId}/reports',
      name: 'IssueHunt Reports',
      description: 'List of reports for an organization. Replace {orgId} with the organization UUID.',
      mimeType: 'text/plain',
    },
    {
      uriTemplate: 'issuehunt://organizations/{orgId}/stats',
      name: 'IssueHunt Organization Stats',
      description: 'Statistics for an organization. Replace {orgId} with the organization UUID.',
      mimeType: 'text/plain',
    },
    ...getReportResourceTemplates(),
    ...getProgramResourceTemplates(),
  ];
}

export async function listResources(): Promise<ResourceDefinition[]> {
  const resources: ResourceDefinition[] = [
    {
      uri: ORG_LIST_URI,
      name: 'Your IssueHunt Organizations',
      description: 'All organizations you are a member of.',
      mimeType: 'text/plain',
    },
  ];

  // Add per-org resources if a default org is configured
  if (config.defaultOrgId) {
    const orgId = config.defaultOrgId;
    resources.push(
      {
        uri: `issuehunt://organizations/${orgId}`,
        name: 'Default Organization',
        description: `Organization details for ${orgId}`,
        mimeType: 'text/plain',
      },
      {
        uri: `issuehunt://organizations/${orgId}/programs`,
        name: 'Programs',
        description: `Programs for organization ${orgId}`,
        mimeType: 'text/plain',
      },
      {
        uri: `issuehunt://organizations/${orgId}/reports`,
        name: 'Reports',
        description: `Reports for organization ${orgId}`,
        mimeType: 'text/plain',
      },
      {
        uri: `issuehunt://organizations/${orgId}/stats`,
        name: 'Organization Stats',
        description: `Statistics for organization ${orgId}`,
        mimeType: 'text/plain',
      }
    );
  }

  return resources;
}

export async function readResource(uri: string): Promise<string> {
  // issuehunt://organizations
  if (uri === ORG_LIST_URI) {
    const result = await issueHuntClient.listOrganizations(true);
    const orgs = result.data;
    if (orgs.length === 0) return 'You are not a member of any organizations.';
    return [
      `# Your Organizations (${orgs.length})`,
      '',
      ...orgs.map(
        (o) => `- **${o.name}** — ID: \`${o.id}\`${o.bountyApproved ? ' — Bounty Approved' : ''}`
      ),
    ].join('\n');
  }

  // issuehunt://organizations/{orgId}
  const orgDetailMatch = uri.match(ORG_DETAIL_PATTERN);
  if (orgDetailMatch) {
    const orgId = orgDetailMatch[1];
    const [org, stats] = await Promise.all([
      issueHuntClient.getOrganization(orgId),
      issueHuntClient.getOrgStats(orgId),
    ]);
    return formatOrganization(org, stats);
  }

  // issuehunt://organizations/{orgId}/reports
  const orgReportsMatch = uri.match(ORG_REPORTS_PATTERN);
  if (orgReportsMatch) {
    const orgId = orgReportsMatch[1];
    const result = await issueHuntClient.listReports({ orgId, perPage: 50 });
    const header = `Reports for organization ${orgId} (${result.total} total, showing ${result.data.length})\n\n`;
    return header + formatReportList(result.data);
  }

  // issuehunt://organizations/{orgId}/programs
  const orgProgramsMatch = uri.match(ORG_PROGRAMS_PATTERN);
  if (orgProgramsMatch) {
    const orgId = orgProgramsMatch[1];
    const result = await issueHuntClient.listPrograms(orgId);
    return formatProgramList(result.data);
  }

  // issuehunt://organizations/{orgId}/stats
  const orgStatsMatch = uri.match(ORG_STATS_PATTERN);
  if (orgStatsMatch) {
    const orgId = orgStatsMatch[1];
    const stats = await issueHuntClient.getOrgStats(orgId);
    return formatOrgStats(orgId, stats);
  }

  // issuehunt://reports/{reportId}
  if (isReportResource(uri)) {
    return handleReportResource(uri);
  }

  // issuehunt://organizations/{orgId}/programs (handled above) + programs list
  if (isProgramsListResource(uri)) {
    return handleProgramsListResource(uri);
  }

  throw new McpError(ErrorCode.InvalidRequest, `Unknown resource URI: ${uri}`);
}
