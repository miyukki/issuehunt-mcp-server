import { issueHuntClient } from '../client/issuehunt.js';
import { formatProgram, formatProgramList } from '../utils/formatters.js';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

const PROGRAMS_LIST_PATTERN = /^issuehunt:\/\/organizations\/([0-9a-f-]+)\/programs$/;
const PROGRAM_DETAIL_PATTERN = /^issuehunt:\/\/programs\/([0-9a-f-]+)$/;

export function isProgramsListResource(uri: string): boolean {
  return PROGRAMS_LIST_PATTERN.test(uri);
}

export function isProgramDetailResource(uri: string): boolean {
  return PROGRAM_DETAIL_PATTERN.test(uri);
}

export async function handleProgramsListResource(uri: string): Promise<string> {
  const match = uri.match(PROGRAMS_LIST_PATTERN);
  if (!match) {
    throw new McpError(ErrorCode.InvalidRequest, `Invalid programs URI: ${uri}`);
  }
  const orgId = match[1];
  const result = await issueHuntClient.listPrograms(orgId);
  return formatProgramList(result.data);
}

export function getProgramResourceTemplates() {
  return [
    {
      uriTemplate: 'issuehunt://organizations/{orgId}/programs',
      name: 'IssueHunt Programs List',
      description: 'List of all programs for an organization. Replace {orgId} with the organization UUID.',
      mimeType: 'text/plain',
    },
  ];
}

export async function listProgramResources(orgId: string) {
  const result = await issueHuntClient.listPrograms(orgId);
  return result.data.map((p) => ({
    uri: `issuehunt://organizations/${orgId}/programs`,
    name: `Programs for org ${orgId}`,
    description: `${result.data.length} programs`,
    mimeType: 'text/plain',
  }));
}
