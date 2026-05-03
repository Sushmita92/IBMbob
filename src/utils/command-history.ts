/**
 * Command History Utility
 * 
 * Tracks command execution history for IBM i sessions.
 */

import { logger } from './logger.js';

/**
 * Command history entry
 */
export interface CommandHistoryEntry {
  command: string;
  timestamp: number;
  success: boolean;
  executionTime: number;
  error?: string;
  screen?: string;
}

/**
 * Command History class
 * Tracks command execution history with configurable size limit
 */
export class CommandHistory {
  private history: CommandHistoryEntry[] = [];
  private maxSize: number;
  
  constructor(maxSize: number = 100) {
    this.maxSize = maxSize;
    logger.debug(`Command history initialized with max size: ${maxSize}`);
  }
  
  /**
   * Add command to history
   * 
   * @param command - The command that was executed
   * @param success - Whether the command succeeded
   * @param executionTime - Time taken to execute in milliseconds
   * @param error - Error message if command failed
   * @param screen - Screen name where command was executed
   */
  addCommand(
    command: string,
    success: boolean,
    executionTime: number,
    error?: string,
    screen?: string
  ): void {
    const entry: CommandHistoryEntry = {
      command,
      timestamp: Date.now(),
      success,
      executionTime,
      error,
      screen,
    };
    
    this.history.push(entry);
    
    // Trim history if it exceeds max size
    if (this.history.length > this.maxSize) {
      const removed = this.history.shift();
      logger.debug(`Removed oldest command from history: ${removed?.command}`);
    }
    
    logger.debug(`Command added to history: ${command} (success: ${success})`);
  }
  
  /**
   * Get recent commands
   * 
   * @param count - Number of recent commands to retrieve (default: 10)
   * @returns Array of recent command entries
   */
  getRecent(count: number = 10): CommandHistoryEntry[] {
    const startIndex = Math.max(0, this.history.length - count);
    return this.history.slice(startIndex);
  }
  
  /**
   * Get all commands
   * 
   * @returns Array of all command entries
   */
  getAll(): CommandHistoryEntry[] {
    return [...this.history];
  }
  
  /**
   * Get failed commands
   * 
   * @returns Array of failed command entries
   */
  getFailures(): CommandHistoryEntry[] {
    return this.history.filter(entry => !entry.success);
  }
  
  /**
   * Get successful commands
   * 
   * @returns Array of successful command entries
   */
  getSuccesses(): CommandHistoryEntry[] {
    return this.history.filter(entry => entry.success);
  }
  
  /**
   * Get commands by screen
   * 
   * @param screen - Screen name to filter by
   * @returns Array of command entries for the specified screen
   */
  getByScreen(screen: string): CommandHistoryEntry[] {
    return this.history.filter(entry => entry.screen === screen);
  }
  
  /**
   * Search commands by pattern
   * 
   * @param pattern - String or RegExp to search for in commands
   * @returns Array of matching command entries
   */
  search(pattern: string | RegExp): CommandHistoryEntry[] {
    const regex = typeof pattern === 'string' 
      ? new RegExp(pattern, 'i') 
      : pattern;
    
    return this.history.filter(entry => regex.test(entry.command));
  }
  
  /**
   * Get commands within time range
   * 
   * @param startTime - Start timestamp (milliseconds)
   * @param endTime - End timestamp (milliseconds, default: now)
   * @returns Array of command entries within the time range
   */
  getByTimeRange(startTime: number, endTime: number = Date.now()): CommandHistoryEntry[] {
    return this.history.filter(
      entry => entry.timestamp >= startTime && entry.timestamp <= endTime
    );
  }
  
  /**
   * Get statistics about command history
   * 
   * @returns Statistics object
   */
  getStatistics(): {
    total: number;
    successful: number;
    failed: number;
    successRate: number;
    averageExecutionTime: number;
    mostCommonCommands: Array<{ command: string; count: number }>;
  } {
    const total = this.history.length;
    const successful = this.history.filter(e => e.success).length;
    const failed = total - successful;
    const successRate = total > 0 ? (successful / total) * 100 : 0;
    
    // Calculate average execution time
    const totalTime = this.history.reduce((sum, e) => sum + e.executionTime, 0);
    const averageExecutionTime = total > 0 ? totalTime / total : 0;
    
    // Find most common commands
    const commandCounts = new Map<string, number>();
    for (const entry of this.history) {
      const count = commandCounts.get(entry.command) || 0;
      commandCounts.set(entry.command, count + 1);
    }
    
    const mostCommonCommands = Array.from(commandCounts.entries())
      .map(([command, count]) => ({ command, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    return {
      total,
      successful,
      failed,
      successRate,
      averageExecutionTime,
      mostCommonCommands,
    };
  }
  
  /**
   * Clear history
   */
  clear(): void {
    const count = this.history.length;
    this.history = [];
    logger.info(`Command history cleared (${count} entries removed)`);
  }
  
  /**
   * Get history size
   * 
   * @returns Number of entries in history
   */
  size(): number {
    return this.history.length;
  }
  
  /**
   * Export history as JSON
   * 
   * @returns JSON string of history
   */
  exportToJSON(): string {
    return JSON.stringify(this.history, null, 2);
  }
  
  /**
   * Import history from JSON
   * 
   * @param json - JSON string to import
   * @returns Number of entries imported
   */
  importFromJSON(json: string): number {
    try {
      const imported = JSON.parse(json) as CommandHistoryEntry[];
      
      if (!Array.isArray(imported)) {
        throw new Error('Invalid history format: expected array');
      }
      
      // Validate entries
      for (const entry of imported) {
        if (!entry.command || typeof entry.timestamp !== 'number') {
          throw new Error('Invalid history entry format');
        }
      }
      
      // Add to history (respecting max size)
      for (const entry of imported) {
        this.history.push(entry);
        if (this.history.length > this.maxSize) {
          this.history.shift();
        }
      }
      
      logger.info(`Imported ${imported.length} command history entries`);
      return imported.length;
      
    } catch (error: any) {
      logger.error('Error importing command history:', error);
      throw new Error(`Failed to import history: ${error.message}`);
    }
  }
}

/**
 * Global command history registry
 * Stores command histories by session name
 */
class CommandHistoryRegistry {
  private histories: Map<string, CommandHistory> = new Map();
  
  /**
   * Get or create command history for a session
   * 
   * @param sessionName - Name of the session
   * @param maxSize - Maximum history size (default: 100)
   * @returns CommandHistory instance
   */
  getHistory(sessionName: string = 'default', maxSize: number = 100): CommandHistory {
    let history = this.histories.get(sessionName);
    
    if (!history) {
      history = new CommandHistory(maxSize);
      this.histories.set(sessionName, history);
      logger.info(`Created new command history for session: ${sessionName}`);
    }
    
    return history;
  }
  
  /**
   * Remove command history for a session
   * 
   * @param sessionName - Name of the session
   */
  removeHistory(sessionName: string): void {
    this.histories.delete(sessionName);
    logger.info(`Removed command history for session: ${sessionName}`);
  }
  
  /**
   * Get all session names with histories
   * 
   * @returns Array of session names
   */
  getSessionNames(): string[] {
    return Array.from(this.histories.keys());
  }
  
  /**
   * Clear all histories
   */
  clearAll(): void {
    this.histories.clear();
    logger.info('Cleared all command histories');
  }
}

// Export singleton registry
export const historyRegistry = new CommandHistoryRegistry();

/**
 * Get command history for a session
 * 
 * @param sessionName - Name of the session (default: 'default')
 * @returns CommandHistory instance
 */
export function getCommandHistory(sessionName: string = 'default'): CommandHistory {
  return historyRegistry.getHistory(sessionName);
}

// Made with Bob