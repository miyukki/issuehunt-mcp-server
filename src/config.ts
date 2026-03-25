import * as dotenv from 'dotenv';

dotenv.config();

export interface Config {
  apiToken: string;
  apiBaseUrl: string;
  defaultOrgId?: string;
}

function loadConfig(): Config {
  const apiToken = process.env.ISSUEHUNT_API_TOKEN;
  if (!apiToken || apiToken.trim() === '') {
    throw new Error(
      'ISSUEHUNT_API_TOKEN environment variable is required but not set. ' +
      'Please set it to your IssueHunt API token.'
    );
  }

  const apiBaseUrl = process.env.ISSUEHUNT_API_BASE_URL || 'https://api.issuehunt.io';
  const defaultOrgId = process.env.ISSUEHUNT_DEFAULT_ORG_ID || undefined;

  return {
    apiToken: apiToken.trim(),
    apiBaseUrl,
    defaultOrgId,
  };
}

export const config = loadConfig();
