import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import { formatUser } from '../utils/formatters.js';
import { handleToolError } from '../utils/errors.js';

export const getUserTools = () => [
  {
    name: 'get_current_user',
    description:
      'Get the currently authenticated user profile. Use this to verify authentication and get your user ID and display name.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
    handler: async (_args: Record<string, unknown>) => {
      try {
        const user = await issueHuntClient.getAuthenticatedUser();
        return {
          content: [
            {
              type: 'text' as const,
              text: formatUser(user),
            },
          ],
        };
      } catch (error) {
        handleToolError(error);
      }
    },
  },
];

// Zod schemas for validation (exported for use in index)
export const GetCurrentUserSchema = z.object({});
