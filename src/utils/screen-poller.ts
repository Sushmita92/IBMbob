/**
 * Screen Polling Utility
 * 
 * Utilities for polling the screen and waiting for specific content or conditions.
 */

import { logger } from './logger.js';
import { readScreen } from '../automation/screen-reader.js';
import type { ScreenContent } from '../types.js';

/**
 * Wait for screen content to match a condition
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param condition - Function that returns true when the desired condition is met
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 2000)
 * @returns Promise with success status and final screen content
 */
export async function waitForScreenCondition(
  windowHandle: number | undefined,
  condition: (screen: ScreenContent) => boolean,
  timeout: number = 30000,
  pollInterval: number = 2000
): Promise<{ success: boolean; screen?: ScreenContent; message: string }> {
  logger.info(`Waiting for screen condition (timeout: ${timeout}ms, poll interval: ${pollInterval}ms)`);
  
  const startTime = Date.now();
  let attempts = 0;
  
  while (Date.now() - startTime < timeout) {
    attempts++;
    
    try {
      logger.debug(`Screen polling attempt ${attempts}...`);
      
      // Read the current screen
      const screen = await readScreen(windowHandle, false, false);
      
      // Check if condition is met
      if (condition(screen)) {
        logger.info(`Screen condition met after ${attempts} attempts`);
        return {
          success: true,
          screen,
          message: 'Condition met',
        };
      }
      
      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      
    } catch (error: any) {
      logger.warn(`Error during screen polling attempt ${attempts}:`, error.message);
      
      // Wait and try again
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }
  
  // Timeout reached
  logger.error(`Screen polling timeout after ${timeout}ms (${attempts} attempts)`);
  return {
    success: false,
    message: `Timeout: Condition not met within ${timeout}ms`,
  };
}

/**
 * Wait for specific text to appear on screen
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param expectedContent - String or RegExp to search for
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 2000)
 * @returns Promise<boolean> - true if content found, false if timeout
 */
export async function waitForScreenContent(
  windowHandle: number,
  expectedContent: string | RegExp,
  timeout: number = 30000,
  pollInterval: number = 2000
): Promise<{ success: boolean; screen?: ScreenContent; message: string }> {
  logger.info(`Waiting for screen content: ${expectedContent}`);
  
  const condition = (screen: ScreenContent) => {
    if (typeof expectedContent === 'string') {
      return screen.content.toLowerCase().includes(expectedContent.toLowerCase());
    } else {
      return expectedContent.test(screen.content);
    }
  };
  
  return waitForScreenCondition(windowHandle, condition, timeout, pollInterval);
}

/**
 * Wait for screen to change from current content
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param timeout - Maximum time to wait in milliseconds (default: 10000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 1000)
 * @returns Promise with success status and new screen content
 */
export async function waitForScreenChange(
  windowHandle: number | undefined,
  timeout: number = 10000,
  pollInterval: number = 1000
): Promise<{ success: boolean; screen?: ScreenContent; message: string }> {
  logger.info(`Waiting for screen to change (timeout: ${timeout}ms)`);
  
  try {
    // Capture initial screen state
    const initialScreen = await readScreen(windowHandle, false, false);
    const initialContent = initialScreen.content;
    
    logger.debug('Initial screen captured, waiting for change...');
    
    const condition = (screen: ScreenContent) => {
      return screen.content !== initialContent;
    };
    
    return waitForScreenCondition(windowHandle, condition, timeout, pollInterval);
    
  } catch (error: any) {
    logger.error('Error capturing initial screen:', error);
    return {
      success: false,
      message: `Failed to capture initial screen: ${error.message}`,
    };
  }
}

/**
 * Wait for message line to contain specific text
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param expectedMessage - String or RegExp to search for in message line
 * @param timeout - Maximum time to wait in milliseconds (default: 10000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 1000)
 * @returns Promise with success status and screen content
 */
export async function waitForMessage(
  windowHandle: number,
  expectedMessage: string | RegExp,
  timeout: number = 10000,
  pollInterval: number = 1000
): Promise<{ success: boolean; screen?: ScreenContent; message: string }> {
  logger.info(`Waiting for message: ${expectedMessage}`);
  
  const condition = (screen: ScreenContent) => {
    if (typeof expectedMessage === 'string') {
      return screen.message_line.toLowerCase().includes(expectedMessage.toLowerCase());
    } else {
      return expectedMessage.test(screen.message_line);
    }
  };
  
  return waitForScreenCondition(windowHandle, condition, timeout, pollInterval);
}

/**
 * Wait for screen title to match
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param expectedTitle - String or RegExp to match against title
 * @param timeout - Maximum time to wait in milliseconds (default: 10000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 1000)
 * @returns Promise with success status and screen content
 */
export async function waitForTitle(
  windowHandle: number,
  expectedTitle: string | RegExp,
  timeout: number = 10000,
  pollInterval: number = 1000
): Promise<{ success: boolean; screen?: ScreenContent; message: string }> {
  logger.info(`Waiting for title: ${expectedTitle}`);
  
  const condition = (screen: ScreenContent) => {
    if (typeof expectedTitle === 'string') {
      return screen.title.toLowerCase().includes(expectedTitle.toLowerCase());
    } else {
      return expectedTitle.test(screen.title);
    }
  };
  
  return waitForScreenCondition(windowHandle, condition, timeout, pollInterval);
}

/**
 * Poll screen until it stabilizes (no changes for a period)
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param stableTime - How long screen must remain unchanged in milliseconds (default: 2000)
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @param pollInterval - How often to check the screen in milliseconds (default: 500)
 * @returns Promise with success status and stable screen content
 */
export async function waitForScreenStable(
  windowHandle: number,
  stableTime: number = 2000,
  timeout: number = 30000,
  pollInterval: number = 500
): Promise<{ success: boolean; screen?: ScreenContent; message: string }> {
  logger.info(`Waiting for screen to stabilize (stable time: ${stableTime}ms, timeout: ${timeout}ms)`);
  
  const startTime = Date.now();
  let lastContent: string | null = null;
  let lastChangeTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    try {
      const screen = await readScreen(windowHandle, false, false);
      
      if (lastContent === null) {
        // First read
        lastContent = screen.content;
        lastChangeTime = Date.now();
      } else if (screen.content !== lastContent) {
        // Content changed
        logger.debug('Screen content changed, resetting stability timer');
        lastContent = screen.content;
        lastChangeTime = Date.now();
      } else {
        // Content unchanged
        const stableDuration = Date.now() - lastChangeTime;
        if (stableDuration >= stableTime) {
          logger.info(`Screen stable for ${stableDuration}ms`);
          return {
            success: true,
            screen,
            message: 'Screen stabilized',
          };
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      
    } catch (error: any) {
      logger.warn('Error during screen stability check:', error.message);
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }
  
  logger.error(`Screen stability timeout after ${timeout}ms`);
  return {
    success: false,
    message: `Timeout: Screen did not stabilize within ${timeout}ms`,
  };
}

// Made with Bob