import { getUserTools } from './users.js';
import { getOrganizationTools } from './organizations.js';
import { getProgramTools } from './programs.js';
import { getReportTools } from './reports.js';
import { getMessageTools } from './messages.js';

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
  handler: (args: Record<string, unknown>) => Promise<{
    content: Array<{ type: 'text'; text: string }>;
  }>;
}

export function getAllTools(): ToolDefinition[] {
  return [
    ...getUserTools(),
    ...getOrganizationTools(),
    ...getProgramTools(),
    ...getReportTools(),
    ...getMessageTools(),
  ] as ToolDefinition[];
}

export { getUserTools, getOrganizationTools, getProgramTools, getReportTools, getMessageTools };
