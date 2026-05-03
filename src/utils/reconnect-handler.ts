/**
 * Reconnection Handler
 * 
 * Handles session disconnection detection and automatic reconnection.
 */

import { logger } from './logger.js';
import { readScreen } from '../automation/screen-reader.js';
import { executePowerShellCommand } from './powershell.js';

/**
 * Reconnection result
 */
export interface ReconnectionResult {
  success: boolean;
  windowHandle?: number;
  message: string;
  error?: string;
}

/**
 * Detect if session has been disconnected
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns Promise<boolean> - true if disconnected
 */
export async function detectDisconnection(
  windowHandle: number
): Promise<boolean> {
  try {
    logger.debug('Checking for session disconnection...');
    
    // Check 1: Verify window still exists
    const windowExists = await checkWindowExists(windowHandle);
    if (!windowExists) {
      logger.warn('Window no longer exists - session disconnected');
      return true;
    }
    
    // Check 2: Read screen and look for disconnection indicators
    try {
      const screen = await readScreen(windowHandle, false, false);
      
      // Look for common disconnection messages
      const disconnectionPatterns = [
        /connection\s+lost/i,
        /connection\s+closed/i,
        /session\s+ended/i,
        /disconnected/i,
        /communication\s+error/i,
        /host\s+not\s+responding/i,
        /connection\s+timed?\s*out/i,
      ];
      
      for (const pattern of disconnectionPatterns) {
        if (pattern.test(screen.content) || pattern.test(screen.message_line)) {
          logger.warn(`Disconnection detected: ${pattern}`);
          return true;
        }
      }
      
      // Check 3: Look for sign-on screen (indicates session was reset)
      const signonPatterns = [
        /sign\s*on/i,
        /signon/i,
        /user\s*id/i,
        /password/i,
      ];
      
      // If we see sign-on screen and title suggests it's the main sign-on
      if (screen.title.toLowerCase().includes('sign') || 
          screen.title.toLowerCase().includes('signon')) {
        for (const pattern of signonPatterns) {
          if (pattern.test(screen.content)) {
            logger.warn('Sign-on screen detected - session may have been reset');
            return true;
          }
        }
      }
      
      logger.debug('No disconnection indicators found');
      return false;
      
    } catch (error: any) {
      logger.error('Error reading screen for disconnection check:', error);
      // If we can't read the screen, assume disconnected
      return true;
    }
    
  } catch (error: any) {
    logger.error('Error detecting disconnection:', error);
    // On error, assume disconnected to be safe
    return true;
  }
}

/**
 * Check if window exists
 * 
 * @param windowHandle - Window handle to check
 * @returns Promise<boolean> - true if window exists
 */
async function checkWindowExists(windowHandle: number): Promise<boolean> {
  try {
    const checkScript = `
      Add-Type @"
        using System;
        using System.Runtime.InteropServices;
        public class WindowChecker {
          [DllImport(\\"user32.dll\\")]
          public static extern bool IsWindow(IntPtr hWnd);
        }
"@
      
      $handle = [IntPtr]${windowHandle}
      $exists = [WindowChecker]::IsWindow($handle)
      
      Write-Output $exists
    `;
    
    const result = await executePowerShellCommand(checkScript);
    return result.stdout.trim().toLowerCase() === 'true';
    
  } catch (error) {
    logger.warn('Error checking window existence:', error);
    return false;
  }
}

/**
 * Attempt to reconnect to a session
 * 
 * Note: This is a placeholder implementation. Full reconnection would require:
 * 1. Launching a new ACS session
 * 2. Performing login with stored credentials
 * 3. Navigating back to the previous screen state
 * 
 * For security reasons, we don't store passwords, so automatic reconnection
 * requires user intervention.
 * 
 * @param sessionName - Name of the session to reconnect
 * @param credentials - Optional credentials for login
 * @returns Promise<ReconnectionResult> - Result of reconnection attempt
 */
export async function attemptReconnect(
  sessionName: string,
  credentials?: { username: string; password: string }
): Promise<ReconnectionResult> {
  try {
    logger.info(`Attempting to reconnect session: ${sessionName}`);
    
    // Check if credentials are provided
    if (!credentials || !credentials.username || !credentials.password) {
      logger.warn('No credentials provided for reconnection');
      return {
        success: false,
        message: 'Automatic reconnection requires credentials',
        error: 'Credentials not provided. User must manually reconnect.',
      };
    }
    
    // Note: Full implementation would:
    // 1. Import and use launchSession from tools/launch-session.ts
    // 2. Pass credentials for automatic login
    // 3. Wait for successful connection
    // 4. Return new window handle
    
    // For now, return a message indicating manual reconnection is needed
    logger.warn('Automatic reconnection not fully implemented');
    
    return {
      success: false,
      message: 'Automatic reconnection not available',
      error: 'Please use launch_ibmi_session tool to reconnect manually',
    };
    
  } catch (error: any) {
    logger.error('Error attempting reconnection:', error);
    return {
      success: false,
      message: 'Reconnection failed',
      error: error.message,
    };
  }
}

/**
 * Monitor session for disconnection
 * 
 * This function can be called periodically to check session health
 * 
 * @param windowHandle - Window handle to monitor
 * @param onDisconnect - Callback function to call if disconnection detected
 * @returns Promise<void>
 */
export async function monitorSession(
  windowHandle: number,
  onDisconnect?: (windowHandle: number) => void | Promise<void>
): Promise<void> {
  try {
    const isDisconnected = await detectDisconnection(windowHandle);
    
    if (isDisconnected) {
      logger.warn(`Session disconnection detected for window ${windowHandle}`);
      
      if (onDisconnect) {
        await onDisconnect(windowHandle);
      }
    }
    
  } catch (error: any) {
    logger.error('Error monitoring session:', error);
  }
}

/**
 * Create a session health check interval
 * 
 * @param windowHandle - Window handle to monitor
 * @param intervalMs - Check interval in milliseconds (default: 30000 = 30 seconds)
 * @param onDisconnect - Callback function to call if disconnection detected
 * @returns NodeJS.Timeout - Interval ID that can be used to stop monitoring
 */
export function startSessionMonitoring(
  windowHandle: number,
  intervalMs: number = 30000,
  onDisconnect?: (windowHandle: number) => void | Promise<void>
): NodeJS.Timeout {
  logger.info(`Starting session monitoring (interval: ${intervalMs}ms)`);
  
  const intervalId = setInterval(async () => {
    await monitorSession(windowHandle, onDisconnect);
  }, intervalMs);
  
  return intervalId;
}

/**
 * Stop session monitoring
 * 
 * @param intervalId - Interval ID returned by startSessionMonitoring
 */
export function stopSessionMonitoring(intervalId: NodeJS.Timeout): void {
  logger.info('Stopping session monitoring');
  clearInterval(intervalId);
}

/**
 * Get reconnection recommendations
 * 
 * @param sessionName - Name of the session
 * @returns Array of recommendation strings
 */
export function getReconnectionRecommendations(sessionName: string): string[] {
  return [
    `Use the launch_ibmi_session tool to start a new session`,
    `Session name: ${sessionName}`,
    `Provide credentials if automatic login is desired`,
    `Check network connectivity to the IBM i system`,
    `Verify the IBM i system is running and accessible`,
    `Check ACS application logs for more details`,
  ];
}

// Made with Bob