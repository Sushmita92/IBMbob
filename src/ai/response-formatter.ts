/**
 * Response Formatter
 * Format screen content into human-readable responses with context and insights
 */

import { logger } from '../utils/logger.js';

export interface ParsedJobInfo {
  totalJobs: number;
  bySubsystem: Record<string, number>;
  byUser: Record<string, number>;
  summary: string;
}

export interface ParsedSystemStatus {
  cpuUsage: number;
  activeJobs: number;
  diskUsage: number;
  summary: string;
  warnings: string[];
}

/**
 * Format screen content into human-readable response
 */
export function formatScreenResponse(
  screenContent: string,
  command: string,
  context?: any
): string {
  logger.info(`📝 Formatting response for command: ${command}`);
  
  const upperCommand = command.toUpperCase();
  
  // Route to specific formatter based on command
  if (upperCommand.includes('WRKACTJOB')) {
    return formatActiveJobsResponse(screenContent, context);
  } else if (upperCommand.includes('WRKSYSSTS')) {
    return formatSystemStatusResponse(screenContent, context);
  } else if (upperCommand.includes('DSPMSG')) {
    return formatMessagesResponse(screenContent, context);
  } else if (upperCommand.includes('DSPLIBL')) {
    return formatLibraryListResponse(screenContent, context);
  } else if (upperCommand.includes('WRKJOB')) {
    return formatJobDetailsResponse(screenContent, context);
  } else if (upperCommand.includes('WRKSPLF')) {
    return formatSpooledFilesResponse(screenContent, context);
  }
  
  // Default formatting
  return formatGenericResponse(screenContent, command, context);
}

/**
 * Parse and format WRKACTJOB output
 */
export function formatActiveJobsResponse(screenContent: string, context?: any): string {
  const jobInfo = parseActiveJobs(screenContent);
  
  let response = `📊 **Active Jobs Summary**\n\n`;
  response += `Total Active Jobs: **${jobInfo.totalJobs}**\n\n`;
  
  if (Object.keys(jobInfo.bySubsystem).length > 0) {
    response += `**Jobs by Subsystem:**\n`;
    for (const [subsystem, count] of Object.entries(jobInfo.bySubsystem)) {
      response += `  • ${subsystem}: ${count} jobs\n`;
    }
    response += `\n`;
  }
  
  if (Object.keys(jobInfo.byUser).length > 0) {
    response += `**Top Users:**\n`;
    const topUsers = Object.entries(jobInfo.byUser)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);
    for (const [user, count] of topUsers) {
      response += `  • ${user}: ${count} jobs\n`;
    }
    response += `\n`;
  }
  
  response += `💡 **Insights:**\n${jobInfo.summary}`;
  
  return response;
}

/**
 * Parse WRKACTJOB output
 */
export function parseActiveJobs(screenContent: string): ParsedJobInfo {
  const lines = screenContent.split('\n');
  let totalJobs = 0;
  const bySubsystem: Record<string, number> = {};
  const byUser: Record<string, number> = {};
  
  // Look for job entries (typically start with job name)
  for (const line of lines) {
    // Skip header and footer lines
    if (line.includes('Work with Active Jobs') || 
        line.includes('Type options') ||
        line.includes('F3=Exit') ||
        line.trim().length < 20) {
      continue;
    }
    
    // Try to parse job line (format varies, but typically has job name, user, subsystem)
    const jobMatch = line.match(/\s+(\w+)\s+(\w+)\s+(\w+)/);
    if (jobMatch) {
      totalJobs++;
      const [, , user, subsystem] = jobMatch;
      
      bySubsystem[subsystem] = (bySubsystem[subsystem] || 0) + 1;
      byUser[user] = (byUser[user] || 0) + 1;
    }
  }
  
  // Generate summary
  let summary = '';
  if (totalJobs === 0) {
    summary = 'No active jobs found or unable to parse job list.';
  } else if (totalJobs < 50) {
    summary = 'System load is light with relatively few active jobs.';
  } else if (totalJobs < 200) {
    summary = 'System load is moderate with a normal number of active jobs.';
  } else {
    summary = 'System load is high with many active jobs. Consider checking system performance.';
  }
  
  return { totalJobs, bySubsystem, byUser, summary };
}

/**
 * Parse and format WRKSYSSTS output
 */
export function formatSystemStatusResponse(screenContent: string, context?: any): string {
  const sysStatus = parseSystemStatus(screenContent);
  
  let response = `🖥️ **System Status**\n\n`;
  
  if (sysStatus.cpuUsage >= 0) {
    const cpuEmoji = sysStatus.cpuUsage > 80 ? '🔴' : sysStatus.cpuUsage > 50 ? '🟡' : '🟢';
    response += `${cpuEmoji} CPU Usage: **${sysStatus.cpuUsage}%**\n`;
  }
  
  if (sysStatus.activeJobs > 0) {
    response += `👥 Active Jobs: **${sysStatus.activeJobs}**\n`;
  }
  
  if (sysStatus.diskUsage >= 0) {
    const diskEmoji = sysStatus.diskUsage > 80 ? '🔴' : sysStatus.diskUsage > 60 ? '🟡' : '🟢';
    response += `💾 Disk Usage: **${sysStatus.diskUsage}%**\n`;
  }
  
  if (sysStatus.warnings.length > 0) {
    response += `\n⚠️ **Warnings:**\n`;
    for (const warning of sysStatus.warnings) {
      response += `  • ${warning}\n`;
    }
  }
  
  response += `\n💡 **Analysis:**\n${sysStatus.summary}`;
  
  return response;
}

/**
 * Parse WRKSYSSTS output
 */
export function parseSystemStatus(screenContent: string): ParsedSystemStatus {
  const lines = screenContent.split('\n');
  let cpuUsage = -1;
  let activeJobs = 0;
  let diskUsage = -1;
  const warnings: string[] = [];
  
  for (const line of lines) {
    // Look for CPU usage
    const cpuMatch = line.match(/CPU.*?(\d+\.?\d*)%/i);
    if (cpuMatch) {
      cpuUsage = parseFloat(cpuMatch[1]);
    }
    
    // Look for active jobs
    const jobsMatch = line.match(/Active jobs.*?(\d+)/i);
    if (jobsMatch) {
      activeJobs = parseInt(jobsMatch[1]);
    }
    
    // Look for disk usage
    const diskMatch = line.match(/(?:Disk|Storage|ASP).*?(\d+\.?\d*)%/i);
    if (diskMatch) {
      diskUsage = parseFloat(diskMatch[1]);
    }
  }
  
  // Generate warnings
  if (cpuUsage > 80) {
    warnings.push('High CPU usage detected - system may be under heavy load');
  }
  if (diskUsage > 80) {
    warnings.push('Disk usage is high - consider freeing up space');
  }
  if (activeJobs > 500) {
    warnings.push('Large number of active jobs - monitor system performance');
  }
  
  // Generate summary
  let summary = '';
  if (cpuUsage < 0 && activeJobs === 0 && diskUsage < 0) {
    summary = 'Unable to parse system status. The screen format may have changed.';
  } else if (warnings.length > 0) {
    summary = 'System requires attention. Review the warnings above.';
  } else if (cpuUsage < 50 && diskUsage < 60) {
    summary = 'System is running smoothly with good resource availability.';
  } else {
    summary = 'System is operating normally with moderate resource usage.';
  }
  
  return { cpuUsage, activeJobs, diskUsage, summary, warnings };
}

/**
 * Format DSPMSG output
 */
export function formatMessagesResponse(screenContent: string, context?: any): string {
  const lines = screenContent.split('\n');
  const messages: Array<{ severity: string; text: string }> = [];
  
  for (const line of lines) {
    // Look for error messages (CPF, MCH, etc.)
    if (line.match(/CPF|MCH|SQL|RNX/)) {
      const severity = line.includes('*ERROR') ? 'ERROR' : 
                      line.includes('*WARN') ? 'WARNING' : 'INFO';
      messages.push({ severity, text: line.trim() });
    }
  }
  
  let response = `📬 **System Messages**\n\n`;
  
  if (messages.length === 0) {
    response += 'No error or warning messages found.\n';
    response += '\n💡 System appears to be running without issues.';
  } else {
    const errors = messages.filter(m => m.severity === 'ERROR');
    const warnings = messages.filter(m => m.severity === 'WARNING');
    
    if (errors.length > 0) {
      response += `🔴 **Errors (${errors.length}):**\n`;
      for (const msg of errors.slice(0, 5)) {
        response += `  • ${msg.text}\n`;
      }
      response += `\n`;
    }
    
    if (warnings.length > 0) {
      response += `🟡 **Warnings (${warnings.length}):**\n`;
      for (const msg of warnings.slice(0, 5)) {
        response += `  • ${msg.text}\n`;
      }
      response += `\n`;
    }
    
    response += `💡 **Recommendation:** Review and address error messages to ensure system stability.`;
  }
  
  return response;
}

/**
 * Format DSPLIBL output
 */
export function formatLibraryListResponse(screenContent: string, context?: any): string {
  const lines = screenContent.split('\n');
  const libraries: string[] = [];
  
  for (const line of lines) {
    // Look for library names (typically 10 characters or less, uppercase)
    const libMatch = line.match(/\s+([A-Z][A-Z0-9]{0,9})\s+/);
    if (libMatch && !line.includes('Display Library List')) {
      libraries.push(libMatch[1]);
    }
  }
  
  let response = `📚 **Library List**\n\n`;
  response += `Total Libraries: **${libraries.length}**\n\n`;
  
  if (libraries.length > 0) {
    response += `**Libraries (in order):**\n`;
    for (let i = 0; i < Math.min(libraries.length, 10); i++) {
      response += `  ${i + 1}. ${libraries[i]}\n`;
    }
    if (libraries.length > 10) {
      response += `  ... and ${libraries.length - 10} more\n`;
    }
  }
  
  return response;
}

/**
 * Format WRKJOB output
 */
export function formatJobDetailsResponse(screenContent: string, context?: any): string {
  let response = `👤 **Job Details**\n\n`;
  response += screenContent.substring(0, 500); // Show first 500 chars
  response += `\n\n💡 Use specific options to view job attributes, job log, or other details.`;
  return response;
}

/**
 * Format WRKSPLF output
 */
export function formatSpooledFilesResponse(screenContent: string, context?: any): string {
  const lines = screenContent.split('\n');
  let spoolCount = 0;
  
  for (const line of lines) {
    if (line.match(/\s+\d+\s+/)) {
      spoolCount++;
    }
  }
  
  let response = `🖨️ **Spooled Files**\n\n`;
  response += `Total Spooled Files: **${spoolCount}**\n\n`;
  response += `💡 Use options to view, hold, release, or delete spooled files.`;
  
  return response;
}

/**
 * Generic response formatter
 */
export function formatGenericResponse(screenContent: string, command: string, context?: any): string {
  let response = `📄 **Command Output: ${command}**\n\n`;
  
  // Show first 20 lines or 1000 characters
  const lines = screenContent.split('\n').slice(0, 20);
  response += lines.join('\n');
  
  if (screenContent.length > 1000) {
    response += `\n\n... (output truncated)`;
  }
  
  return response;
}

/**
 * Add insights to response based on context
 */
export function addInsights(response: string, command: string, context?: any): string {
  // This can be enhanced with more sophisticated analysis
  return response;
}

// Made with Bob
