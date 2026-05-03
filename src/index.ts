#!/usr/bin/env node

/**
 * IBM i MCP Server
 *
 * Model Context Protocol server for IBM i Access Client Solutions automation.
 * Provides tools for launching ACS sessions and sending keystrokes.
 * Enhanced with AI features for natural language processing, suggestions, and workflows.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { logger, LogLevel } from './utils/logger.js';
import { launchSessionTool, handleLaunchSession } from './tools/launch-session.js';
import { sendKeysTool, handleSendKeys } from './tools/send-keys.js';
import { readScreenTool, handleReadScreen } from './tools/read-screen.js';
import { executeCommandTool, handleExecuteCommand } from './tools/execute-command.js';
import { navigateMenuTool, handleNavigateMenu } from './tools/navigate-menu.js';
import { fillScreenFieldsTool, handleFillScreenFields } from './tools/fill-fields.js';
import { getSessionStatusTool, handleGetSessionStatus } from './tools/session-status.js';
import { aiContext } from './ai/ai-context.js';

// Set log level from environment variable
const logLevel = process.env.LOG_LEVEL?.toUpperCase() || 'INFO';
logger.setLevel(LogLevel[logLevel as keyof typeof LogLevel] || LogLevel.INFO);

/**
 * Create and configure the MCP server
 */
function createServer(): Server {
  const server = new Server(
    {
      name: 'ibmi-mcp-server',
      version: '0.1.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Register tool list handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    logger.debug('Listing available tools');
    return {
      tools: [
        launchSessionTool,
        sendKeysTool,
        readScreenTool,
        executeCommandTool,
        navigateMenuTool,
        fillScreenFieldsTool,
        getSessionStatusTool,
      ],
    };
  });

  // Register tool call handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    logger.info(`Tool called: ${name}`);
    logger.debug('Tool arguments:', args);

    try {
      switch (name) {
        case 'launch_ibmi_session':
          return await handleLaunchSession(args);

        case 'send_keys':
          return await handleSendKeys(args);

        case 'read_screen':
          return await handleReadScreen(args);

        case 'execute_command':
          return await handleExecuteCommand(args);

        case 'navigate_menu':
          return await handleNavigateMenu(args);

        case 'fill_screen_fields':
          return await handleFillScreenFields(args);

        case 'get_session_status':
          return await handleGetSessionStatus(args);

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error: any) {
      logger.error(`Error executing tool ${name}:`, error);
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

/**
 * Main entry point
 */
async function main() {
  logger.info('Starting IBM i MCP Server v0.1.0');
  logger.info(`Log level: ${LogLevel[logger['level']]}`);
  logger.info('🤖 AI features initialized and ready');

  try {
    const server = createServer();
    const transport = new StdioServerTransport();

    logger.info('Connecting server to transport...');
    await server.connect(transport);

    logger.info('IBM i MCP Server is running');
    logger.info('Available tools: launch_ibmi_session, send_keys, read_screen, execute_command, navigate_menu, fill_screen_fields, get_session_status');

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Received SIGINT, shutting down...');
      await server.close();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM, shutting down...');
      await server.close();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Fatal error:', error);
    process.exit(1);
  }
}

// Run the server
main().catch((error) => {
  logger.error('Unhandled error:', error);
  process.exit(1);
});

// Made with Bob
