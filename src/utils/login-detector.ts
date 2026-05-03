/**
 * Login Detection Utility
 *
 * Detects when IBM i login completes by polling the screen
 * and looking for indicators that the user is logged in.
 */

import { logger } from './logger.js';
import { readScreen } from '../automation/screen-reader.js';

/**
 * Sign On screen indicators
 */
const SIGN_ON_INDICATORS = [
  /Sign On/i,
  /User\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\./i,  // User field with dots
  /Password\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\.\s*\./i,  // Password field with dots
  /System\s*\.\s*\.\s*\.\s*\.\s*\.\s*\./i,  // System field
  /Program\/procedure/i,
];

/**
 * Login success indicators to look for on the screen
 */
const LOGIN_SUCCESS_INDICATORS = [
  /Main Menu/i,
  /IBM i Main Menu/i,
  /MAIN/i,
  /Selection or command/i,
  /==>/,  // Command prompt
  /Command ==>/i,
  /User tasks/i,
  /System tasks/i,
];

/**
 * Login failure indicators
 */
const LOGIN_FAILURE_INDICATORS = [
  /not correct/i,
  /not valid/i,
  /CPF1120/i,  // User does not exist or password not correct
  /CPF1107/i,  // Password not correct
  /CPF1116/i,  // User profile disabled
];

/**
 * Detect if we're on the IBM i Sign On screen
 *
 * @param screenContent - The screen content to check
 * @returns boolean - true if on Sign On screen
 */
export function isSignOnScreen(screenContent: string): boolean {
  logger.debug('Checking for Sign On screen...');
  
  // Check if any Sign On indicators are present
  for (const indicator of SIGN_ON_INDICATORS) {
    if (indicator.test(screenContent)) {
      logger.debug(`Sign On screen detected: ${indicator}`);
      return true;
    }
  }
  
  return false;
}

/**
 * Wait for IBM i login to complete
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 2000)
 * @returns Promise<boolean> - true if login succeeded, false if timeout or login failed
 */
export async function waitForLogin(
  windowHandle: number,
  timeout: number = 30000,
  pollInterval: number = 2000
): Promise<{ success: boolean; message: string; screenContent?: string }> {
  logger.info(`Waiting for login to complete (timeout: ${timeout}ms, poll interval: ${pollInterval}ms)`);
  
  const startTime = Date.now();
  let attempts = 0;
  
  while (Date.now() - startTime < timeout) {
    attempts++;
    
    try {
      logger.debug(`Login detection attempt ${attempts}...`);
      
      // Read the current screen
      const screen = await readScreen(windowHandle, false, false);
      const content = screen.content.toLowerCase();
      const messageLine = screen.message_line.toLowerCase();
      
      logger.debug(`Screen title: ${screen.title}`);
      logger.debug(`Message line: ${screen.message_line}`);
      
      // Check for login failure indicators first
      for (const indicator of LOGIN_FAILURE_INDICATORS) {
        if (indicator.test(content) || indicator.test(messageLine)) {
          logger.error(`Login failure detected: ${indicator}`);
          return {
            success: false,
            message: `Login failed: ${screen.message_line || 'Invalid credentials or user profile issue'}`,
            screenContent: screen.content,
          };
        }
      }
      
      // Check for login success indicators
      for (const indicator of LOGIN_SUCCESS_INDICATORS) {
        if (indicator.test(content) || indicator.test(screen.title)) {
          logger.info(`Login success detected: ${indicator}`);
          return {
            success: true,
            message: 'Login completed successfully',
            screenContent: screen.content,
          };
        }
      }
      
      // If we're still here, login hasn't completed yet
      logger.debug('Login not yet complete, waiting...');
      
      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      
    } catch (error: any) {
      logger.warn(`Error during login detection attempt ${attempts}:`, error.message);
      
      // If we can't read the screen, wait and try again
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }
  
  // Timeout reached
  logger.error(`Login detection timeout after ${timeout}ms (${attempts} attempts)`);
  return {
    success: false,
    message: `Login timeout: Could not verify login completion within ${timeout}ms`,
  };
}

/**
 * Check if currently at command line prompt
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns Promise<boolean> - true if at command line
 */
export async function isAtCommandLine(windowHandle: number): Promise<boolean> {
  try {
    const screen = await readScreen(windowHandle, false, false);
    const content = screen.content.toLowerCase();
    
    // Look for command line indicators
    const commandLineIndicators = [
      /==>/,
      /command ==>/i,
      /selection or command/i,
    ];
    
    for (const indicator of commandLineIndicators) {
      if (indicator.test(content)) {
        return true;
      }
    }
    
    return false;
  } catch (error) {
    logger.error('Error checking for command line:', error);
    return false;
  }
}

/**
 * Wait for command line prompt to appear
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param timeout - Maximum time to wait in milliseconds (default: 10000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 1000)
 * @returns Promise<boolean> - true if command line appeared, false if timeout
 */
export async function waitForCommandLine(
  windowHandle: number,
  timeout: number = 10000,
  pollInterval: number = 1000
): Promise<boolean> {
  logger.info(`Waiting for command line prompt (timeout: ${timeout}ms)`);
  
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    if (await isAtCommandLine(windowHandle)) {
      logger.info('Command line prompt detected');
      return true;
    }
    
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
  
  logger.warn('Command line prompt not detected within timeout');
  return false;
}

// Made with Bob