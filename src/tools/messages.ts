import { z } from 'zod';
import { issueHuntClient } from '../client/issuehunt.js';
import { formatMessages } from '../utils/formatters.js';
import { handleToolError } from '../utils/errors.js';

export const getMessageTools = () => [
  {
    name: 'get_report_messages',
    description:
      'Get all messages in a vulnerability report thread. Messages include the initial report content, researcher responses, and organization replies. Fetches up to 300 messages.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to fetch messages for.',
        },
      },
      required: ['reportId'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId } = z.object({ reportId: z.string().uuid() }).parse(args);
        const result = await issueHuntClient.getReportMessages(reportId);
        return { content: [{ type: 'text' as const, text: formatMessages(result.data) }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'edit_message',
    description:
      'Edit an existing message in a vulnerability report thread. Use this to correct mistakes in a previously sent message.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        messageId: {
          type: 'string',
          description: 'The message UUID to edit.',
        },
        content: {
          type: 'string',
          description: 'The new message content. Supports Markdown formatting.',
        },
      },
      required: ['messageId', 'content'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { messageId, content } = z
          .object({
            messageId: z.string().uuid(),
            content: z.string().min(1),
          })
          .parse(args);
        const message = await issueHuntClient.editMessage(messageId, content);
        const text = [
          `# Message Updated`,
          `- **Message ID:** ${message.id}`,
          `- **Sent By:** ${message.sender.displayName}`,
          `- **Affiliation:** ${message.affiliation}`,
          '',
          '## Updated Content',
          message.content,
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },

  {
    name: 'post_message',
    description:
      'Send a message to a researcher in a vulnerability report thread. The message will be visible to both the researcher and all organization members with access to the report. Use this to request additional information, provide status updates, or communicate triage decisions.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reportId: {
          type: 'string',
          description: 'The report UUID to send the message to.',
        },
        content: {
          type: 'string',
          description: 'The message content. Supports Markdown formatting.',
        },
      },
      required: ['reportId', 'content'],
    },
    handler: async (args: Record<string, unknown>) => {
      try {
        const { reportId, content } = z
          .object({
            reportId: z.string().uuid(),
            content: z.string().min(1),
          })
          .parse(args);
        const message = await issueHuntClient.postMessage(reportId, content);
        const text = [
          `# Message Sent`,
          `- **Message ID:** ${message.id}`,
          `- **Report ID:** ${reportId}`,
          `- **Sent By:** ${message.sender.displayName}`,
          `- **Affiliation:** ${message.affiliation}`,
          `- **Sent At:** ${new Date(message.sentAt).toLocaleString()}`,
          '',
          '## Message Content',
          message.content,
        ].join('\n');
        return { content: [{ type: 'text' as const, text }] };
      } catch (error) {
        handleToolError(error);
      }
    },
  },
];
