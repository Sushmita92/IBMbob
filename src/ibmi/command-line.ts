/**
 * IBM i Command Line Access
 * 
 * Provides functions to access and use the IBM i command line (F21).
 */

import { logger } from '../utils/logger.js';
import { sendKeys } from '../tools/send-keys.js';
import { readScreen } from '../automation/screen-reader.js';
import { waitForScreenChange } from '../utils/screen-poller.js';
import { waitForCommandCompletion } from './command-detector.js';
import { parseErrorMessage, isCommandError } from './error-handler.js';
import { getRule } from '../utils/config.js';

/**
 * Result of command execution
 */
export interface CommandExecutionResult {
  success: boolean;
  output: string;
  error?: string;
  executionTimeMs: number;
}

/**
 * Access IBM i command line using F21 key
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns true if command line accessed successfully
 */
export async function accessCommandLine(windowHandle?: number): Promise<boolean> {
  logger.info('Accessing command line...');
  
  try {
    // Read screen to check if command line is already available
    const screen = await readScreen(windowHandle, false, false);
    
    // Check if command line prompt is already visible (===> or Selection or command)
    const hasCommandLine = screen.content.includes('===>') || 
                          screen.content.includes('====>') ||
                          screen.content.toLowerCase().includes('selection or command') ||
                          screen.content.toLowerCase().includes('command');
    
    if (hasCommandLine) {
      logger.info('Command line already available on screen');
      return true;
    }
    
    // If no command line visible, try Shift+F9 (equivalent to F21 on 5250)
    // SendKeys uses + for Shift modifier
    logger.info('No command line visible, trying Shift+F9 (F21 equivalent)...');
    const result = await sendKeys('+{F9}', windowHandle);
    
    if (!result.success) {
      logger.error('Failed to send Shift+F9:', result.error);
      return false;
    }
    
    // Wait a moment for command line to appear
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Verify command line is active
    const screenAfter = await readScreen(windowHandle, false, false);
    const hasCommandLineAfter = screenAfter.content.includes('===>') || 
                                screenAfter.content.includes('====>') ||
                                screenAfter.content.toLowerCase().includes('command');
    
    if (hasCommandLineAfter) {
      logger.info('Command line accessed successfully via Shift+F9');
      return true;
    } else {
      logger.warn('Command line may not be active after Shift+F9');
      // Return true anyway - we'll attempt to type the command
      return true;
    }
    
  } catch (error: any) {
    logger.error('Error accessing command line:', error);
    return false;
  }
}

/**
 * Execute a command on the command line
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param command - CL command to execute
 * @param timeout - Timeout in milliseconds (default: 30000)
 * @returns Command execution result
 */
export async function executeOnCommandLine(
  windowHandle: number | undefined,
  command: string,
  timeout: number = 30000
): Promise<CommandExecutionResult> {
  const startTime = Date.now();
  logger.info(`Executing command: ${command}`);
  
  try {
    // Access command line
    const commandLineAccessed = await accessCommandLine(windowHandle);
    if (!commandLineAccessed) {
      return {
        success: false,
        output: '',
        error: 'Failed to access command line',
        executionTimeMs: Date.now() - startTime,
      };
    }
    
    // Type the command and press Enter in one go to avoid focus issues
    logger.debug('Typing command and pressing ENTER...');
    const typeResult = await sendKeys(command + '{ENTER}', windowHandle);
    if (!typeResult.success) {
      return {
        success: false,
        output: '',
        error: `Failed to type command: ${typeResult.error}`,
        executionTimeMs: Date.now() - startTime,
      };
    }
    
    // Wait for command to complete
    logger.debug('Waiting for command completion...');
    const completed = await waitForCommandCompletion(windowHandle, timeout);
    
    if (!completed) {
      return {
        success: false,
        output: '',
        error: 'Command execution timeout',
        executionTimeMs: Date.now() - startTime,
      };
    }
    
    // Read the result screen
    logger.debug('Reading command result...');
    const resultScreen = await readScreen(windowHandle, false, false);
    
    // Check for errors
    const errorInfo = parseErrorMessage(resultScreen.content);
    if (errorInfo.hasError) {
      logger.warn('Command completed with error:', errorInfo.errorMessage);
      return {
        success: false,
        output: resultScreen.content,
        error: errorInfo.errorMessage,
        executionTimeMs: Date.now() - startTime,
      };
    }
    
    // Success
    logger.info('Command executed successfully');
    return {
      success: true,
      output: resultScreen.content,
      executionTimeMs: Date.now() - startTime,
    };
    
  } catch (error: any) {
    logger.error('Error executing command:', error);
    return {
      success: false,
      output: '',
      error: error.message,
      executionTimeMs: Date.now() - startTime,
    };
  }
}

/**
 * Execute a command and wait for specific screen content
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param command - CL command to execute
 * @param expectedContent - Content to wait for after execution
 * @param timeout - Timeout in milliseconds (default: 30000)
 * @returns Command execution result
 */
export async function executeAndWaitFor(
  windowHandle: number,
  command: string,
  expectedContent: string | RegExp,
  timeout: number = 30000
): Promise<CommandExecutionResult> {
  const startTime = Date.now();
  logger.info(`Executing command and waiting for: ${expectedContent}`);
  
  try {
    // Execute the command
    const result = await executeOnCommandLine(windowHandle, command, timeout);
    
    if (!result.success) {
      return result;
    }
    
    // Check if expected content is present
    const matches = typeof expectedContent === 'string'
      ? result.output.toLowerCase().includes(expectedContent.toLowerCase())
      : expectedContent.test(result.output);
    
    if (matches) {
      logger.info('Expected content found in command output');
      return {
        ...result,
        executionTimeMs: Date.now() - startTime,
      };
    } else {
      logger.warn('Expected content not found in command output');
      return {
        success: false,
        output: result.output,
        error: 'Expected content not found in output',
        executionTimeMs: Date.now() - startTime,
      };
    }
    
  } catch (error: any) {
    logger.error('Error in executeAndWaitFor:', error);
    return {
      success: false,
      output: '',
      error: error.message,
      executionTimeMs: Date.now() - startTime,
    };
  }
}

/**
 * Clear the command line
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns true if cleared successfully
 */
export async function clearCommandLine(windowHandle: number): Promise<boolean> {
  logger.debug('Clearing command line');
  
  try {
    // Send ESC to clear command line
    const result = await sendKeys('{ESC}', windowHandle);
    return result.success;
  } catch (error: any) {
    logger.error('Error clearing command line:', error);
    return false;
  }
}

/**
 * Check if currently on command line
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns true if on command line
 */
export async function isOnCommandLine(windowHandle: number): Promise<boolean> {
  try {
    const screen = await readScreen(windowHandle, false, false);
    
    // Check for command line indicators
    return screen.content.includes('====>') || 
           screen.content.toLowerCase().includes('command') ||
           screen.cursor_position.row >= 23;
  } catch (error: any) {
    logger.error('Error checking command line status:', error);
    return false;
  }
}

// Made with Bob