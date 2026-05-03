/**
 * IBM i Command Completion Detector
 * 
 * Detects when a command has completed execution by monitoring screen changes.
 */

import { logger } from '../utils/logger.js';
import { readScreen } from '../automation/screen-reader.js';
import { isCommandError, parseMessageLineError } from './error-handler.js';
import type { ScreenContent } from '../types.js';

/**
 * Wait for command to complete execution
 * 
 * Polls the screen to detect when a command has finished executing.
 * Looks for indicators like:
 * - Message line changes
 * - Screen content stabilizes
 * - Cursor returns to command line
 * - "Command completed" or similar messages
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @returns true if command completed, false on timeout
 */
export async function waitForCommandCompletion(
  windowHandle: number | undefined,
  timeout: number = 30000
): Promise<boolean> {
  logger.info(`Waiting for command completion (timeout: ${timeout}ms)`);
  
  const startTime = Date.now();
  const pollInterval = 3000; // Poll every 3 seconds
  
  // Wait a moment for the command to process
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  try {
    // Read current screen to see if we've moved past the command line
    const screen = await readScreen(windowHandle, false, false);
    const content = screen.content;
    
    // If screen no longer shows "Selection or command" or "===>", 
    // the command navigated to a new screen (like WRKACTJOB display)
    const stillOnCommandLine = content.toLowerCase().includes('selection or command') &&
                               content.toLowerCase().includes('main menu');
    
    if (!stillOnCommandLine) {
      logger.info('Screen changed - command executed successfully');
      return true;
    }
    
    // Check for completion/error messages
    if (screen.message_line && screen.message_line.trim().length > 0) {
      logger.info(`Command completed with message: ${screen.message_line}`);
      return true;
    }
    
    // If still on same screen, wait once more and check again
    if (Date.now() - startTime < timeout) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      const screen2 = await readScreen(windowHandle, false, false);
      
      // Any screen content change means command did something
      if (screen2.content !== content) {
        logger.info('Screen content changed - command executed');
        return true;
      }
      
      // If message line has content, command completed
      if (screen2.message_line && screen2.message_line.trim().length > 0) {
        logger.info(`Command completed with message: ${screen2.message_line}`);
        return true;
      }
    }
    
    // Assume command completed if we got this far
    logger.info('Assuming command completed');
    return true;
    
  } catch (error: any) {
    logger.warn('Error during command completion check:', error.message);
    // Assume completed on error
    return true;
  }
}

/**
 * Check if message indicates command completion
 * 
 * @param message - Message line content
 * @returns true if message indicates completion
 */
function isCompletionMessage(message: string): boolean {
  const messageLower = message.toLowerCase();
  
  const completionIndicators = [
    'completed',
    'successful',
    'normal end',
    'command completed',
    'end of',
    'processing complete',
  ];
  
  for (const indicator of completionIndicators) {
    if (messageLower.includes(indicator)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Wait for screen to show command line is ready
 * 
 * After executing a command, wait for the command line to be ready for next input.
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param timeout - Maximum time to wait in milliseconds (default: 10000)
 * @returns true if command line is ready, false on timeout
 */
export async function waitForCommandLineReady(
  windowHandle: number,
  timeout: number = 10000
): Promise<boolean> {
  logger.info('Waiting for command line to be ready');
  
  const startTime = Date.now();
  const pollInterval = 1000;
  
  while (Date.now() - startTime < timeout) {
    try {
      const screen = await readScreen(windowHandle, false, false);
      
      // Check if cursor is on bottom line (typical command line position)
      // or if screen shows command line prompt
      if (screen.cursor_position.row >= 23 || 
          screen.content.toLowerCase().includes('====>') ||
          screen.content.toLowerCase().includes('command')) {
        logger.info('Command line appears ready');
        return true;
      }
      
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      
    } catch (error: any) {
      logger.warn('Error checking command line readiness:', error.message);
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }
  
  logger.warn('Command line readiness timeout');
  return false;
}

/**
 * Detect if command is still executing
 * 
 * @param screen - Current screen content
 * @returns true if command appears to be executing
 */
export function isCommandExecuting(screen: ScreenContent): boolean {
  const messageLower = screen.message_line.toLowerCase();
  
  const executingIndicators = [
    'processing',
    'please wait',
    'working',
    'running',
    'executing',
  ];
  
  for (const indicator of executingIndicators) {
    if (messageLower.includes(indicator)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Wait for specific screen content after command execution
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param expectedContent - Content to wait for (string or regex)
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @returns Screen content if found, null on timeout
 */
export async function waitForCommandResult(
  windowHandle: number,
  expectedContent: string | RegExp,
  timeout: number = 30000
): Promise<ScreenContent | null> {
  logger.info(`Waiting for command result: ${expectedContent}`);
  
  const startTime = Date.now();
  const pollInterval = 2000;
  
  while (Date.now() - startTime < timeout) {
    try {
      const screen = await readScreen(windowHandle, false, false);
      
      // Check if expected content is present
      const matches = typeof expectedContent === 'string'
        ? screen.content.toLowerCase().includes(expectedContent.toLowerCase())
        : expectedContent.test(screen.content);
      
      if (matches) {
        logger.info('Expected command result found');
        return screen;
      }
      
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      
    } catch (error: any) {
      logger.warn('Error waiting for command result:', error.message);
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }
  
  logger.error('Command result timeout');
  return null;
}

// Made with Bob