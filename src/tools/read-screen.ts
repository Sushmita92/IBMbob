/**
 * Read Screen Tool
 * 
 * This tool captures and reads the content of an IBM i ACS 5250 screen using OCR.
 */

import { logger } from '../utils/logger.js';
import { readScreen } from '../automation/screen-reader.js';
import type { ScreenContent } from '../types.js';

/**
 * Read screen content from ACS window
 */
export async function readScreenContent(
  windowHandle?: number,
  includeScreenshot?: boolean,
  parseFields?: boolean
): Promise<ScreenContent> {
  try {
    logger.info('Reading screen content...');

    const startTime = Date.now();

    // Read screen using screen reader
    const screenContent = await readScreen(
      windowHandle,
      includeScreenshot ?? false,
      parseFields ?? false
    );

    const duration = Date.now() - startTime;
    logger.info(`Screen read completed in ${duration}ms`);

    return screenContent;
  } catch (error: any) {
    logger.error('Error reading screen:', error);
    throw error;
  }
}

/**
 * MCP Tool Definition for read_screen
 */
export const readScreenTool = {
  name: 'read_screen',
  description: 'Capture and read the content of an IBM i ACS 5250 screen using OCR. Returns structured screen data including title, content, cursor position, and message line.',
  inputSchema: {
    type: 'object',
    properties: {
      window_handle: {
        type: 'number',
        description: 'Optional window handle to target. If not provided, searches for ACS window automatically.',
      },
      include_screenshot: {
        type: 'boolean',
        description: 'Include base64-encoded screenshot in the response. Default is false.',
      },
      parse_fields: {
        type: 'boolean',
        description: 'Parse and identify input field positions on the screen. Default is false.',
      },
    },
    required: [],
  },
};

/**
 * MCP Tool Handler for read_screen
 */
export async function handleReadScreen(args: any): Promise<any> {
  try {
    const result = await readScreenContent(
      args.window_handle,
      args.include_screenshot,
      args.parse_fields
    );

    // Format the response
    const response = {
      title: result.title,
      content: result.content,
      cursor_position: result.cursor_position,
      message_line: result.message_line,
    };

    // Add optional fields if present
    if (result.fields) {
      Object.assign(response, { fields: result.fields });
    }

    if (result.screenshot) {
      Object.assign(response, { 
        screenshot: `[Base64 image data: ${result.screenshot.length} bytes]`,
        screenshot_data: result.screenshot 
      });
    }

    // Create formatted text output
    let textOutput = `IBM i Screen Content\n`;
    textOutput += `${'='.repeat(80)}\n\n`;
    textOutput += `Title: ${result.title}\n\n`;
    textOutput += `Cursor Position: Row ${result.cursor_position.row}, Col ${result.cursor_position.col}\n\n`;
    textOutput += `Message Line: ${result.message_line}\n\n`;
    
    if (result.fields && result.fields.length > 0) {
      textOutput += `Fields Detected: ${result.fields.length}\n\n`;
    }

    textOutput += `Screen Content (24x80):\n`;
    textOutput += `${'-'.repeat(80)}\n`;
    textOutput += result.content;
    textOutput += `\n${'-'.repeat(80)}\n`;

    return {
      content: [
        {
          type: 'text',
          text: textOutput,
        },
        {
          type: 'text',
          text: `\n\nStructured Data:\n${JSON.stringify(response, null, 2)}`,
        },
      ],
    };
  } catch (error: any) {
    logger.error('Error in handleReadScreen:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error reading screen: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
}

// Made with Bob