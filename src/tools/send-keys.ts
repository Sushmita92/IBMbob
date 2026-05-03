/**
 * Send Keys Tool
 * 
 * This tool sends keystrokes to an active window, typically an IBM i ACS session.
 */

import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from '../utils/logger.js';
import { executePowerShellScript } from '../utils/powershell.js';
import { getRule } from '../utils/config.js';
import type { SendKeysResult } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// When compiled, this file is at dist/tools/send-keys.js
// So we need to go up 2 levels to reach project root
const PROJECT_ROOT = join(__dirname, '..', '..');

/**
 * Send keystrokes to a window
 */
export async function sendKeys(
  keys: string,
  windowHandle?: number,
  delayMs?: number
): Promise<SendKeysResult> {
  try {
    logger.info('Sending keys:', keys);

    // Prepare PowerShell script arguments
    const scriptPath = join(PROJECT_ROOT, 'scripts', 'send-keys.ps1');
    const args: Record<string, string | boolean> = {
      Keys: keys,
    };

    if (windowHandle !== undefined && windowHandle > 0) {
      args.WindowHandle = String(windowHandle);
      logger.debug('Using window handle:', windowHandle);
    }

    // Use provided delay or default from rules
    const defaultDelay = getRule('sessionManagement.timing.keystrokeDelay');
    const actualDelay = delayMs !== undefined && delayMs > 0 ? delayMs : defaultDelay;
    if (actualDelay > 0) {
      args.DelayMs = String(actualDelay);
    }

    // Execute PowerShell script
    logger.debug('Executing send-keys script:', scriptPath);
    const result = await executePowerShellScript(scriptPath, args);

    if (result.exitCode !== 0) {
      logger.error('PowerShell script failed:', result.stderr);
      return {
        success: false,
        error: result.stderr || 'Failed to send keys',
      };
    }

    // Parse JSON output from PowerShell
    try {
      const output = JSON.parse(result.stdout);
      logger.info('Keys sent successfully:', output);
      return output;
    } catch (parseError) {
      logger.error('Failed to parse PowerShell output:', result.stdout);
      return {
        success: false,
        error: 'Failed to parse send keys result',
      };
    }
  } catch (error: any) {
    logger.error('Error sending keys:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * MCP Tool Definition for send_keys
 */
export const sendKeysTool = {
  name: 'send_keys',
  description: 'Send keystrokes to an IBM i ACS session window. Supports special keys like {ENTER}, {TAB}, {F1}-{F24}, etc.',
  inputSchema: {
    type: 'object',
    properties: {
      keys: {
        type: 'string',
        description: 'The keystrokes to send. Use {ENTER} for Enter, {TAB} for Tab, {F1}-{F24} for function keys, etc. Regular text is sent as-is.',
      },
      window_handle: {
        type: 'number',
        description: 'Optional window handle to target. If not provided, sends to the currently active window.',
      },
      delay_ms: {
        type: 'number',
        description: 'Optional delay in milliseconds after sending keys. Default is 100ms.',
      },
    },
    required: ['keys'],
  },
};

/**
 * MCP Tool Handler for send_keys
 */
export async function handleSendKeys(args: any): Promise<any> {
  const result = await sendKeys(
    args.keys,
    args.window_handle,
    args.delay_ms
  );

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

// Made with Bob
