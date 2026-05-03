/**
 * Enhanced logger with performance tracking and detailed logging
 */

export interface PerformanceMetric {
  operation: string;
  duration: number;
  timestamp: Date;
}

export interface LogEntry {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  timestamp: Date;
  context?: any;
}

export class EnhancedLogger {
  private performanceMetrics: Map<string, number[]> = new Map();
  private logHistory: LogEntry[] = [];
  private maxHistorySize: number = 1000;
  private debugMode: boolean = false;

  constructor(debugMode: boolean = false) {
    this.debugMode = debugMode;
  }

  /**
   * Log performance metric
   */
  logPerformance(operation: string, duration: number): void {
    if (!this.performanceMetrics.has(operation)) {
      this.performanceMetrics.set(operation, []);
    }
    this.performanceMetrics.get(operation)!.push(duration);

    if (this.debugMode) {
      this.debug(`Performance: ${operation} took ${duration}ms`);
    }
  }

  /**
   * Get performance report
   */
  getPerformanceReport(): string {
    let report = '\n=== Performance Report ===\n';
    
    if (this.performanceMetrics.size === 0) {
      report += 'No performance metrics recorded.\n';
      return report;
    }

    for (const [operation, durations] of this.performanceMetrics) {
      const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
      const max = Math.max(...durations);
      const min = Math.min(...durations);
      const count = durations.length;
      
      report += `\n${operation}:\n`;
      report += `  Executions: ${count}\n`;
      report += `  Average: ${avg.toFixed(2)}ms\n`;
      report += `  Min: ${min}ms\n`;
      report += `  Max: ${max}ms\n`;
      
      // Add warning if performance is degrading
      if (avg > 1000) {
        report += `  ⚠️  Warning: Average duration exceeds 1 second\n`;
      }
    }
    
    return report;
  }

  /**
   * Get performance metrics for specific operation
   */
  getOperationMetrics(operation: string): {
    avg: number;
    min: number;
    max: number;
    count: number;
  } | null {
    const durations = this.performanceMetrics.get(operation);
    if (!durations || durations.length === 0) {
      return null;
    }

    return {
      avg: durations.reduce((a, b) => a + b, 0) / durations.length,
      min: Math.min(...durations),
      max: Math.max(...durations),
      count: durations.length
    };
  }

  /**
   * Clear performance metrics
   */
  clearPerformanceMetrics(): void {
    this.performanceMetrics.clear();
  }

  /**
   * Log info message
   */
  info(message: string, context?: any): void {
    this.log('info', message, context);
    console.log(`ℹ️  ${message}`);
  }

  /**
   * Log warning message
   */
  warn(message: string, context?: any): void {
    this.log('warn', message, context);
    console.warn(`⚠️  ${message}`);
  }

  /**
   * Log error message
   */
  error(message: string, context?: any): void {
    this.log('error', message, context);
    console.error(`❌ ${message}`);
  }

  /**
   * Log debug message (only if debug mode enabled)
   */
  debug(message: string, context?: any): void {
    if (this.debugMode) {
      this.log('debug', message, context);
      console.debug(`🔍 ${message}`);
    }
  }

  /**
   * Internal log method
   */
  private log(level: LogEntry['level'], message: string, context?: any): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      context
    };

    this.logHistory.push(entry);

    // Trim history if it exceeds max size
    if (this.logHistory.length > this.maxHistorySize) {
      this.logHistory = this.logHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Get log history
   */
  getLogHistory(level?: LogEntry['level']): LogEntry[] {
    if (level) {
      return this.logHistory.filter(entry => entry.level === level);
    }
    return [...this.logHistory];
  }

  /**
   * Get recent logs
   */
  getRecentLogs(count: number = 10): LogEntry[] {
    return this.logHistory.slice(-count);
  }

  /**
   * Clear log history
   */
  clearLogHistory(): void {
    this.logHistory = [];
  }

  /**
   * Export logs to string
   */
  exportLogs(): string {
    let output = '=== Log Export ===\n';
    output += `Generated: ${new Date().toISOString()}\n`;
    output += `Total Entries: ${this.logHistory.length}\n\n`;

    for (const entry of this.logHistory) {
      const timestamp = entry.timestamp.toISOString();
      const level = entry.level.toUpperCase().padEnd(5);
      output += `[${timestamp}] ${level} ${entry.message}\n`;
      
      if (entry.context) {
        output += `  Context: ${JSON.stringify(entry.context)}\n`;
      }
    }

    return output;
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalLogs: number;
    byLevel: Record<string, number>;
    performanceOps: number;
    avgPerformance: number;
  } {
    const byLevel: Record<string, number> = {
      info: 0,
      warn: 0,
      error: 0,
      debug: 0
    };

    for (const entry of this.logHistory) {
      byLevel[entry.level]++;
    }

    let totalDuration = 0;
    let totalOps = 0;
    
    for (const durations of this.performanceMetrics.values()) {
      totalDuration += durations.reduce((a, b) => a + b, 0);
      totalOps += durations.length;
    }

    return {
      totalLogs: this.logHistory.length,
      byLevel,
      performanceOps: totalOps,
      avgPerformance: totalOps > 0 ? totalDuration / totalOps : 0
    };
  }

  /**
   * Measure execution time of a function
   */
  async measureAsync<T>(
    operation: string,
    fn: () => Promise<T>
  ): Promise<T> {
    const start = Date.now();
    try {
      const result = await fn();
      const duration = Date.now() - start;
      this.logPerformance(operation, duration);
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      this.logPerformance(operation, duration);
      this.error(`${operation} failed after ${duration}ms`, { error });
      throw error;
    }
  }

  /**
   * Measure execution time of a synchronous function
   */
  measure<T>(operation: string, fn: () => T): T {
    const start = Date.now();
    try {
      const result = fn();
      const duration = Date.now() - start;
      this.logPerformance(operation, duration);
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      this.logPerformance(operation, duration);
      this.error(`${operation} failed after ${duration}ms`, { error });
      throw error;
    }
  }

  /**
   * Enable debug mode
   */
  enableDebug(): void {
    this.debugMode = true;
    this.info('Debug mode enabled');
  }

  /**
   * Disable debug mode
   */
  disableDebug(): void {
    this.debugMode = false;
    this.info('Debug mode disabled');
  }

  /**
   * Check if debug mode is enabled
   */
  isDebugEnabled(): boolean {
    return this.debugMode;
  }
}

// Export singleton instance
export const enhancedLogger = new EnhancedLogger(
  process.env.DEBUG === 'true' || process.env.DEBUG === '1'
);

// Made with Bob
