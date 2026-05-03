/**
 * Command Suggestion Engine
 * Suggest next logical commands based on current screen and context
 */

import { logger } from '../utils/logger.js';

export interface CommandSuggestion {
  command: string;
  reason: string;
  priority: number;
  parameters?: Record<string, any>;
}

/**
 * Suggestion rules based on screen type
 */
const SUGGESTION_RULES: Record<string, CommandSuggestion[]> = {
  "WRKACTJOB": [
    { command: "WRKJOB", reason: "View details of a specific job", priority: 9 },
    { command: "ENDJOB", reason: "End a job if needed", priority: 7 },
    { command: "WRKSYSSTS", reason: "Check overall system status", priority: 8 },
    { command: "DSPJOBLOG", reason: "View job log for troubleshooting", priority: 6 }
  ],
  "WRKSYSSTS": [
    { command: "WRKACTJOB", reason: "See what jobs are running", priority: 9 },
    { command: "WRKDSKSTS", reason: "Check disk status in detail", priority: 8 },
    { command: "DSPMSG", reason: "Check for system messages", priority: 7 },
    { command: "WRKSYSACT", reason: "View system activity", priority: 6 }
  ],
  "DSPMSG": [
    { command: "DSPJOBLOG", reason: "View detailed job log", priority: 8 },
    { command: "WRKACTJOB", reason: "Check if jobs are affected", priority: 7 },
    { command: "WRKSYSSTS", reason: "Check system health", priority: 6 }
  ],
  "DSPLIBL": [
    { command: "WRKOBJ", reason: "Work with objects in a library", priority: 8 },
    { command: "ADDLIBLE", reason: "Add a library to the list", priority: 6 },
    { command: "RMVLIBLE", reason: "Remove a library from the list", priority: 5 }
  ],
  "WRKJOB": [
    { command: "DSPJOBLOG", reason: "View the job log", priority: 9 },
    { command: "WRKACTJOB", reason: "Return to active jobs list", priority: 7 },
    { command: "ENDJOB", reason: "End this job if needed", priority: 6 }
  ],
  "WRKSPLF": [
    { command: "DSPSPLF", reason: "Display a spooled file", priority: 8 },
    { command: "DLTSPLF", reason: "Delete old spooled files", priority: 6 },
    { command: "WRKOUTQ", reason: "Work with output queues", priority: 7 }
  ],
  "WRKSBMJOB": [
    { command: "WRKJOB", reason: "View details of a submitted job", priority: 8 },
    { command: "DSPJOBLOG", reason: "Check job log for errors", priority: 7 },
    { command: "WRKACTJOB", reason: "See all active jobs", priority: 6 }
  ],
  "DSPJOBLOG": [
    { command: "WRKJOB", reason: "Return to job details", priority: 8 },
    { command: "DSPMSG", reason: "Check system messages", priority: 7 },
    { command: "WRKACTJOB", reason: "View all active jobs", priority: 6 }
  ]
};

/**
 * Context-based suggestion patterns
 */
const CONTEXT_PATTERNS: Array<{
  pattern: RegExp;
  suggestions: CommandSuggestion[];
}> = [
  {
    pattern: /error|fail|problem/i,
    suggestions: [
      { command: "DSPMSG", reason: "Check for error messages", priority: 9 },
      { command: "DSPJOBLOG", reason: "View job log for details", priority: 8 },
      { command: "WRKPRB", reason: "Work with problems", priority: 7 }
    ]
  },
  {
    pattern: /cpu|performance|slow/i,
    suggestions: [
      { command: "WRKSYSSTS", reason: "Check system performance", priority: 9 },
      { command: "WRKACTJOB", reason: "See what's consuming resources", priority: 8 },
      { command: "WRKSYSACT", reason: "View detailed system activity", priority: 7 }
    ]
  },
  {
    pattern: /disk|storage|space/i,
    suggestions: [
      { command: "WRKDSKSTS", reason: "Check disk status", priority: 9 },
      { command: "WRKSYSSTS", reason: "View overall system status", priority: 7 }
    ]
  },
  {
    pattern: /user|profile/i,
    suggestions: [
      { command: "WRKACTJOB", reason: "Find jobs for the user", priority: 8 },
      { command: "DSPUSRPRF", reason: "Display user profile", priority: 7 }
    ]
  },
  {
    pattern: /job.*end|kill.*job|stop.*job/i,
    suggestions: [
      { command: "WRKACTJOB", reason: "Find the job to end", priority: 9 },
      { command: "ENDJOB", reason: "End the job (requires confirmation)", priority: 7 }
    ]
  }
];

/**
 * Suggest next logical commands based on current screen
 */
export function suggestNextCommands(
  currentScreen: string,
  lastCommand?: string,
  context?: any
): CommandSuggestion[] {
  logger.info(`💡 Generating command suggestions`);
  
  const suggestions: CommandSuggestion[] = [];
  
  // Get suggestions based on last command
  if (lastCommand) {
    const upperCommand = lastCommand.toUpperCase();
    for (const [cmdPattern, cmdSuggestions] of Object.entries(SUGGESTION_RULES)) {
      if (upperCommand.includes(cmdPattern)) {
        suggestions.push(...cmdSuggestions);
        logger.info(`Found ${cmdSuggestions.length} suggestions for ${cmdPattern}`);
        break;
      }
    }
  }
  
  // Get context-based suggestions from screen content
  for (const { pattern, suggestions: contextSuggestions } of CONTEXT_PATTERNS) {
    if (pattern.test(currentScreen)) {
      suggestions.push(...contextSuggestions);
      logger.info(`Added context-based suggestions for pattern: ${pattern}`);
    }
  }
  
  // Add general suggestions if we don't have many
  if (suggestions.length < 3) {
    suggestions.push(
      { command: "WRKSYSSTS", reason: "Check system status", priority: 5 },
      { command: "WRKACTJOB", reason: "View active jobs", priority: 5 },
      { command: "DSPMSG", reason: "Check messages", priority: 4 }
    );
  }
  
  // Remove duplicates and sort by priority
  const uniqueSuggestions = removeDuplicateSuggestions(suggestions);
  uniqueSuggestions.sort((a, b) => b.priority - a.priority);
  
  // Return top 5 suggestions
  const topSuggestions = uniqueSuggestions.slice(0, 5);
  logger.info(`Returning ${topSuggestions.length} suggestions`);
  
  return topSuggestions;
}

/**
 * Remove duplicate suggestions (same command)
 */
function removeDuplicateSuggestions(suggestions: CommandSuggestion[]): CommandSuggestion[] {
  const seen = new Map<string, CommandSuggestion>();
  
  for (const suggestion of suggestions) {
    const existing = seen.get(suggestion.command);
    if (!existing || suggestion.priority > existing.priority) {
      seen.set(suggestion.command, suggestion);
    }
  }
  
  return Array.from(seen.values());
}

/**
 * Get suggestions for a specific scenario
 */
export function getSuggestionsForScenario(scenario: string): CommandSuggestion[] {
  const lowerScenario = scenario.toLowerCase();
  
  if (lowerScenario.includes('performance') || lowerScenario.includes('slow')) {
    return [
      { command: "WRKSYSSTS", reason: "Check system performance metrics", priority: 10 },
      { command: "WRKACTJOB", reason: "Identify resource-intensive jobs", priority: 9 },
      { command: "WRKSYSACT", reason: "View detailed system activity", priority: 8 },
      { command: "WRKDSKSTS", reason: "Check disk I/O performance", priority: 7 }
    ];
  }
  
  if (lowerScenario.includes('error') || lowerScenario.includes('problem')) {
    return [
      { command: "DSPMSG", reason: "Check for error messages", priority: 10 },
      { command: "DSPJOBLOG", reason: "Review job log for errors", priority: 9 },
      { command: "WRKPRB", reason: "Work with system problems", priority: 8 }
    ];
  }
  
  if (lowerScenario.includes('disk') || lowerScenario.includes('space')) {
    return [
      { command: "WRKDSKSTS", reason: "Check disk usage", priority: 10 },
      { command: "WRKSYSSTS", reason: "View overall system status", priority: 8 },
      { command: "RCLSTG", reason: "Reclaim storage if needed", priority: 6 }
    ];
  }
  
  if (lowerScenario.includes('job')) {
    return [
      { command: "WRKACTJOB", reason: "View all active jobs", priority: 10 },
      { command: "WRKJOB", reason: "Work with specific job", priority: 8 },
      { command: "WRKSBMJOB", reason: "Check submitted jobs", priority: 7 }
    ];
  }
  
  // Default suggestions
  return [
    { command: "WRKSYSSTS", reason: "Check system status", priority: 7 },
    { command: "WRKACTJOB", reason: "View active jobs", priority: 7 },
    { command: "DSPMSG", reason: "Check messages", priority: 6 }
  ];
}

/**
 * Get follow-up suggestions after an action
 */
export function getFollowUpSuggestions(
  action: string,
  result: 'success' | 'error',
  context?: any
): CommandSuggestion[] {
  if (result === 'error') {
    return [
      { command: "DSPMSG", reason: "Check error messages", priority: 10 },
      { command: "DSPJOBLOG", reason: "Review job log", priority: 9 },
      { command: "WRKPRB", reason: "Check for system problems", priority: 7 }
    ];
  }
  
  // Success follow-ups based on action
  const upperAction = action.toUpperCase();
  
  if (upperAction.includes('END')) {
    return [
      { command: "WRKACTJOB", reason: "Verify job was ended", priority: 9 },
      { command: "WRKSYSSTS", reason: "Check system status", priority: 7 }
    ];
  }
  
  if (upperAction.includes('START') || upperAction.includes('SUBMIT')) {
    return [
      { command: "WRKACTJOB", reason: "Verify job is running", priority: 9 },
      { command: "WRKSBMJOB", reason: "Check submitted jobs", priority: 8 },
      { command: "DSPJOBLOG", reason: "Monitor job progress", priority: 7 }
    ];
  }
  
  return [];
}

/**
 * Format suggestions for display
 */
export function formatSuggestions(suggestions: CommandSuggestion[]): string {
  if (suggestions.length === 0) {
    return '';
  }
  
  let formatted = '\n💡 **Suggested Next Steps:**\n';
  
  for (let i = 0; i < suggestions.length; i++) {
    const suggestion = suggestions[i];
    formatted += `  ${i + 1}. **${suggestion.command}** - ${suggestion.reason}\n`;
  }
  
  return formatted;
}

/**
 * Get suggestions based on screen content analysis
 */
export function analyzScreenForSuggestions(screenContent: string): CommandSuggestion[] {
  const suggestions: CommandSuggestion[] = [];
  
  // Check for specific indicators in screen content
  if (screenContent.includes('No active jobs') || screenContent.includes('0 jobs')) {
    suggestions.push({
      command: "WRKSYSSTS",
      reason: "System appears idle, check overall status",
      priority: 7
    });
  }
  
  if (screenContent.match(/error|fail|CPF|MCH/i)) {
    suggestions.push({
      command: "DSPMSG",
      reason: "Errors detected, check messages",
      priority: 10
    });
  }
  
  if (screenContent.match(/\d{2,3}%.*CPU/i)) {
    const cpuMatch = screenContent.match(/(\d{2,3})%.*CPU/i);
    if (cpuMatch && parseInt(cpuMatch[1]) > 80) {
      suggestions.push({
        command: "WRKACTJOB",
        reason: "High CPU usage detected, identify resource-intensive jobs",
        priority: 9
      });
    }
  }
  
  return suggestions;
}

// Made with Bob
