import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';
import { AxiosError } from 'axios';

export function mapHttpError(error: AxiosError): McpError {
  const status = error.response?.status;
  const responseData = error.response?.data as Record<string, unknown> | undefined;
  const apiMessage =
    (responseData?.message as string) ||
    (responseData?.error as string) ||
    error.message;

  if (!status) {
    return new McpError(
      ErrorCode.InternalError,
      `Network error: ${error.message}`
    );
  }

  switch (status) {
    case 400:
      return new McpError(
        ErrorCode.InvalidParams,
        `Bad request: ${apiMessage}`
      );
    case 401:
      return new McpError(
        ErrorCode.InvalidRequest,
        `Authentication failed. Please check your ISSUEHUNT_API_TOKEN. Details: ${apiMessage}`
      );
    case 403:
      return new McpError(
        ErrorCode.InvalidRequest,
        `Access forbidden. You do not have permission to perform this action. Details: ${apiMessage}`
      );
    case 404:
      return new McpError(
        ErrorCode.InvalidParams,
        `Resource not found: ${apiMessage}`
      );
    case 422:
      return new McpError(
        ErrorCode.InvalidParams,
        `Validation error: ${apiMessage}`
      );
    case 429:
      return new McpError(
        ErrorCode.InternalError,
        `Rate limit exceeded. Please try again later. Details: ${apiMessage}`
      );
    case 500:
    case 502:
    case 503:
      return new McpError(
        ErrorCode.InternalError,
        `IssueHunt server error (${status}): ${apiMessage}`
      );
    default:
      return new McpError(
        ErrorCode.InternalError,
        `HTTP ${status}: ${apiMessage}`
      );
  }
}

export function handleToolError(error: unknown): never {
  if (error instanceof McpError) {
    throw error;
  }
  if (error instanceof Error) {
    throw new McpError(ErrorCode.InternalError, error.message);
  }
  throw new McpError(ErrorCode.InternalError, String(error));
}
