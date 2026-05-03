/**
 * Session Monitoring Utility
 * 
 * Tracks session state, uptime, and activity for IBM i ACS sessions.
 */

import { logger } from './logger.js';
import { executePowerShellCommand } from './powershell.js';

/**
 * Session Monitor class
 * Tracks session state and activity
 */
export class SessionMonitor {
  private sessionStartTime: number;
  private lastActivityTime: number;
  private windowHandle: number;
  private sessionName: string;
  
  constructor(windowHandle: number, sessionName: string = 'default') {
    this.sessionStartTime = Date.now();
    this.lastActivityTime = Date.now();
    this.windowHandle = windowHandle;
    this.sessionName = sessionName;
    
    logger.info(`Session monitor initialized for session: ${sessionName}`);
  }
  
  /**
   * Check if session is still active
   * Verifies that the window still exists and the process is running
   */
  async isActive(): Promise<boolean> {
    try {
      logger.debug('Checking if session is active...');
      
      // Check if window still exists using PowerShell
      const checkScript = `
        Add-Type @"
          using System;
          using System.Runtime.InteropServices;
          public class WindowChecker {
            [DllImport(\\"user32.dll\\")]
            public static extern bool IsWindow(IntPtr hWnd);
          }
"@
        
        $handle = [IntPtr]${this.windowHandle}
        $exists = [WindowChecker]::IsWindow($handle)
        
        Write-Output $exists
      `;
      
      try {
        const result = await executePowerShellCommand(checkScript);
        const isActive = result.stdout.trim().toLowerCase() === 'true';
        
        logger.debug(`Session active status: ${isActive}`);
        return isActive;
      } catch (error) {
        logger.warn('Error checking window existence, assuming inactive:', error);
        return false;
      }
      
    } catch (error: any) {
      logger.error('Error checking session activity:', error);
      return false;
    }
  }
  
  /**
   * Get session uptime in seconds
   */
  getUptime(): number {
    return Math.floor((Date.now() - this.sessionStartTime) / 1000);
  }
  
  /**
   * Get session uptime as formatted string
   */
  getUptimeFormatted(): string {
    const seconds = this.getUptime();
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
  
  /**
   * Update last activity timestamp
   * Call this whenever an action is performed on the session
   */
  recordActivity(): void {
    this.lastActivityTime = Date.now();
    logger.debug('Activity recorded');
  }
  
  /**
   * Get time since last activity in seconds
   */
  getIdleTime(): number {
    return Math.floor((Date.now() - this.lastActivityTime) / 1000);
  }
  
  /**
   * Get idle time as formatted string
   */
  getIdleTimeFormatted(): string {
    const seconds = this.getIdleTime();
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    
    if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }
  
  /**
   * Get window handle
   */
  getWindowHandle(): number {
    return this.windowHandle;
  }
  
  /**
   * Get session name
   */
  getSessionName(): string {
    return this.sessionName;
  }
  
  /**
   * Get session start time
   */
  getStartTime(): Date {
    return new Date(this.sessionStartTime);
  }
  
  /**
   * Get last activity time
   */
  getLastActivityTime(): Date {
    return new Date(this.lastActivityTime);
  }
  
  /**
   * Get comprehensive session status
   */
  async getStatus(): Promise<{
    active: boolean;
    sessionName: string;
    windowHandle: number;
    uptime: number;
    uptimeFormatted: string;
    idleTime: number;
    idleTimeFormatted: string;
    startTime: string;
    lastActivity: string;
  }> {
    const active = await this.isActive();
    
    return {
      active,
      sessionName: this.sessionName,
      windowHandle: this.windowHandle,
      uptime: this.getUptime(),
      uptimeFormatted: this.getUptimeFormatted(),
      idleTime: this.getIdleTime(),
      idleTimeFormatted: this.getIdleTimeFormatted(),
      startTime: this.getStartTime().toISOString(),
      lastActivity: this.getLastActivityTime().toISOString(),
    };
  }
  
  /**
   * Reset session start time (for reconnection scenarios)
   */
  resetStartTime(): void {
    this.sessionStartTime = Date.now();
    this.lastActivityTime = Date.now();
    logger.info('Session start time reset');
  }
  
  /**
   * Update window handle (for reconnection scenarios)
   */
  updateWindowHandle(newHandle: number): void {
    logger.info(`Updating window handle from ${this.windowHandle} to ${newHandle}`);
    this.windowHandle = newHandle;
    this.recordActivity();
  }
}

/**
 * Global session monitor registry
 * Stores active session monitors by session name
 */
class SessionMonitorRegistry {
  private monitors: Map<string, SessionMonitor> = new Map();
  
  /**
   * Register a new session monitor
   */
  register(sessionName: string, monitor: SessionMonitor): void {
    logger.info(`Registering session monitor: ${sessionName}`);
    this.monitors.set(sessionName, monitor);
  }
  
  /**
   * Get session monitor by name
   */
  get(sessionName: string): SessionMonitor | undefined {
    return this.monitors.get(sessionName);
  }
  
  /**
   * Remove session monitor
   */
  unregister(sessionName: string): void {
    logger.info(`Unregistering session monitor: ${sessionName}`);
    this.monitors.delete(sessionName);
  }
  
  /**
   * Get all registered session names
   */
  getSessionNames(): string[] {
    return Array.from(this.monitors.keys());
  }
  
  /**
   * Get all active sessions
   */
  async getActiveSessions(): Promise<string[]> {
    const activeSessions: string[] = [];
    
    for (const [name, monitor] of this.monitors.entries()) {
      const isActive = await monitor.isActive();
      if (isActive) {
        activeSessions.push(name);
      }
    }
    
    return activeSessions;
  }
  
  /**
   * Clear all monitors
   */
  clear(): void {
    logger.info('Clearing all session monitors');
    this.monitors.clear();
  }
}

// Export singleton registry
export const sessionRegistry = new SessionMonitorRegistry();

/**
 * Create and register a new session monitor
 */
export function createSessionMonitor(
  windowHandle: number,
  sessionName: string = 'default'
): SessionMonitor {
  const monitor = new SessionMonitor(windowHandle, sessionName);
  sessionRegistry.register(sessionName, monitor);
  return monitor;
}

/**
 * Get session monitor by name
 */
export function getSessionMonitor(sessionName: string = 'default'): SessionMonitor | undefined {
  return sessionRegistry.get(sessionName);
}

// Made with Bob