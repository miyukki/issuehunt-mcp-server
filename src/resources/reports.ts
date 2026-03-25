import { issueHuntClient } from '../client/issuehunt.js';
import { formatReport, formatReportList, formatMessages } from '../utils/formatters.js';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

const REPORT_URI_PATTERN = /^issuehunt:\/\/reports\/([0-9a-f-]+)$/;

export function isReportResource(uri: string): boolean {
  return REPORT_URI_PATTERN.test(uri);
}

export async function handleReportResource(uri: string): Promise<string> {
  const match = uri.match(REPORT_URI_PATTERN);
  if (!match) {
    throw new McpError(ErrorCode.InvalidRequest, `Invalid report URI: ${uri}`);
  }

  const reportId = match[1];
  const [report, messagesResult] = await Promise.all([
    issueHuntClient.getReport(reportId),
    issueHuntClient.getReportMessages(reportId),
  ]);

  const reportText = formatReport(report);
  const messagesText = formatMessages(messagesResult.data);
  return `${reportText}\n\n---\n\n${messagesText}`;
}

export function getReportResourceTemplates() {
  return [
    {
      uriTemplate: 'issuehunt://reports/{reportId}',
      name: 'IssueHunt Report',
      description: 'Full vulnerability report with all messages. Replace {reportId} with the report UUID.',
      mimeType: 'text/plain',
    },
  ];
}

export async function listReportResources(orgId: string) {
  const result = await issueHuntClient.listReports({ orgId, perPage: 50 });
  return result.data.map((r) => ({
    uri: `issuehunt://reports/${r.id}`,
    name: `Report #${r.metadata.number}: ${r.metadata.title}`,
    description: `State: ${r.metadata.state} | Severity: ${r.assessment.severity} | By: ${r.sender.displayName}`,
    mimeType: 'text/plain',
  }));
}
