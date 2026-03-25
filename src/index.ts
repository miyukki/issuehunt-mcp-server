import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListResourceTemplatesRequestSchema,
  McpError,
  ErrorCode,
} from '@modelcontextprotocol/sdk/types.js';

import { config } from './config.js';
import { issueHuntClient } from './client/issuehunt.js';
import { getAllTools } from './tools/index.js';
import { listResources, readResource, getResourceTemplates } from './resources/index.js';

async function validateToken(): Promise<void> {
  try {
    const user = await issueHuntClient.getAuthenticatedUser();
    process.stderr.write(
      `[issuehunt-mcp] Authenticated as: ${user.displayName} (${user.uniqueName})\n`
    );
  } catch (error) {
    if (error instanceof McpError) {
      throw new Error(`Token validation failed: ${error.message}`);
    }
    throw error;
  }
}

async function main(): Promise<void> {
  // Validate the API token before starting
  await validateToken();

  const server = new Server(
    {
      name: 'issuehunt-mcp',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
    }
  );

  const tools = getAllTools();

  // Register tool list handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      })),
    };
  });

  // Register tool call handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;

    const tool = tools.find((t) => t.name === name);
    if (!tool) {
      throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    }

    return tool.handler(args as Record<string, unknown>);
  });

  // Register resource list handler
  server.setRequestHandler(ListResourcesRequestSchema, async () => {
    const resources = await listResources();
    return { resources };
  });

  // Register resource templates handler
  server.setRequestHandler(ListResourceTemplatesRequestSchema, async () => {
    const resourceTemplates = getResourceTemplates();
    return { resourceTemplates };
  });

  // Register resource read handler
  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const { uri } = request.params;
    const text = await readResource(uri);
    return {
      contents: [
        {
          uri,
          mimeType: 'text/plain',
          text,
        },
      ],
    };
  });

  // Connect via stdio transport
  const transport = new StdioServerTransport();
  await server.connect(transport);

  process.stderr.write('[issuehunt-mcp] Server started and ready.\n');
}

main().catch((error) => {
  process.stderr.write(`[issuehunt-mcp] Fatal error: ${error.message}\n`);
  process.exit(1);
});
