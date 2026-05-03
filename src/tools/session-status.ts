/**
 * Get Session Status Tool
 * 
 * This tool retrieves the current status of an IBM i ACS session.
 */

import { logger } from '../utils/logger.js';
import { getSessionMonitor } from '../utils/session-monitor.js';
import { readScreen } from '../automation/screen-reader.js';

/**
 * Session status result
 */
export interface SessionStatusResult {
  is_connected: boolean;
  session_name: string;
  current_user: string;
  current_screen: string;
  uptime_seconds: number;
  window_handle?: number;
  idle_time_seconds?: number;
  error?: string;
}

/**
 * Get session status
 * 
 * @param sessionName - Name of the session (optional, uses default if not provided)
 * @returns Promise<SessionStatusResult> - Session status information
 */
export async function getSessionStatus(
  sessionName?: string
): Promise<SessionStatusResult> {
  try {
    logger.info(`Getting session status for: ${sessionName || 'default'}`);
    
    // Get session monitor
    const monitor = getSessionMonitor(sessionName || 'default');
    
    if (!monitor) {
      logger.warn('No active session monitor found');
      return {
        is_connected: false,
        session_name: sessionName || 'default',
        current_user: 'Unknown',
        current_screen: 'No active session',
        uptime_seconds: 0,
        error: 'No active session found',
      };
    }
    
    // Check if session is still active
    const isActive = await monitor.isActive();
    
    if (!isActive) {
      logger.warn('Session is no longer active');
      return {
        is_connected: false,
        session_name: monitor.getSessionName(),
        current_user: 'Unknown',
        current_screen: 'Session disconnected',
        uptime_seconds: monitor.getUptime(),
        error: 'Session window no longer exists',
      };
    }
    
    // Get window handle
    const windowHandle = monitor.getWindowHandle();
    
    // Read current screen to get user and screen info
    let currentUser = 'Unknown';
    let currentScreen = 'Unknown';
    
    try {
      const screen = await readScreen(windowHandle, false, false);
      
      // Extract screen title
      currentScreen = screen.title || 'Unknown';
      
      // Try to extract username from screen content
      // Look for common patterns like "User: USERNAME" or "Signed on as USERNAME"
      const userPatterns = [
        /User[:\s]+([A-Z0-9]+)/i,
        /Signed on as[:\s]+([A-Z0-9]+)/i,
        /Current user[:\s]+([A-Z0-9]+)/i,
        /Profile[:\s]+([A-Z0-9]+)/i,
      ];
      
      for (const pattern of userPatterns) {
        const match = screen.content.match(pattern);
        if (match && match[1]) {
          currentUser = match[1].trim();
          break;
        }
      }
      
      logger.debug(`Current screen: ${currentScreen}, User: ${currentUser}`);
      
    } catch (error: any) {
      logger.warn('Failed to read screen for status:', error.message);
      // Continue with unknown values
    }
    
    // Get uptime and idle time
    const uptime = monitor.getUptime();
    const idleTime = monitor.getIdleTime();
    
    logger.info(`Session status retrieved: connected=${isActive}, uptime=${uptime}s`);
    
    return {
      is_connected: true,
      session_name: monitor.getSessionName(),
      current_user: currentUser,
      current_screen: currentScreen,
      uptime_seconds: uptime,
      window_handle: windowHandle,
      idle_time_seconds: idleTime,
    };
    
  } catch (error: any) {
    logger.error('Error getting session status:', error);
    return {
      is_connected: false,
      session_name: sessionName || 'default',
      current_user: 'Unknown',
      current_screen: 'Error',
      uptime_seconds: 0,
      error: error.message,
    };
  }
}

/**
 * MCP Tool Definition for get_session_status
 */
export const getSessionStatusTool = {
  name: 'get_session_status',
  description: 'Get the current status of an IBM i ACS session, including connection state, current user, screen title, and uptime information.',
  inputSchema: {
    type: 'object',
    properties: {
      session_name: {
        type: 'string',
        description: 'Optional name of the session to check. If not provided, uses the default session.',
      },
    },
    required: [],
  },
};

/**
 * MCP Tool Handler for get_session_status
 */
export async function handleGetSessionStatus(args: any): Promise<any> {
  try {
    const result = await getSessionStatus(args.session_name);
    
    // Format response
    let textOutput = `IBM i Session Status\n`;
    textOutput += `${'='.repeat(80)}\n\n`;
    textOutput += `Session Name: ${result.session_name}\n`;
    textOutput += `Connection Status: ${result.is_connected ? '✅ Connected' : '❌ Disconnected'}\n`;
    textOutput += `Current User: ${result.current_user}\n`;
    textOutput += `Current Screen: ${result.current_screen}\n`;
    textOutput += `Uptime: ${result.uptime_seconds} seconds (${formatUptime(result.uptime_seconds)})\n`;
    
    if (result.window_handle) {
      textOutput += `Window Handle: ${result.window_handle}\n`;
    }
    
    if (result.idle_time_seconds !== undefined) {
      textOutput += `Idle Time: ${result.idle_time_seconds} seconds (${formatUptime(result.idle_time_seconds)})\n`;
    }
    
    if (result.error) {
      textOutput += `\n⚠️ Error: ${result.error}\n`;
    }
    
    return {
      content: [
        {
          type: 'text',
          text: textOutput,
        },
        {
          type: 'text',
          text: `\n\nStructured Data:\n${JSON.stringify(result, null, 2)}`,
        },
      ],
    };
  } catch (error: any) {
    logger.error('Error in handleGetSessionStatus:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error getting session status: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
}

/**
 * Format uptime in human-readable format
 */
function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
}

// Made with Bob