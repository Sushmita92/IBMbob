/**
 * Natural Language Command Mapper
 * Maps natural language phrases to IBM i commands
 */

import { logger } from '../utils/logger.js';

export interface CommandMapping {
  command?: string;
  tool?: string;
  parameters?: any;
  confidence: number;
  explanation?: string;
}

/**
 * Common phrase mappings for IBM i commands
 */
const PHRASE_MAPPINGS: Record<string, CommandMapping> = {
  // System Status
  "show me active jobs": { command: "WRKACTJOB", confidence: 0.95, explanation: "Display all currently running jobs" },
  "list active jobs": { command: "WRKACTJOB", confidence: 0.95, explanation: "Display all currently running jobs" },
  "what jobs are running": { command: "WRKACTJOB", confidence: 0.90, explanation: "Display all currently running jobs" },
  "check system status": { command: "WRKSYSSTS", confidence: 0.95, explanation: "Display system status including CPU and disk usage" },
  "system status": { command: "WRKSYSSTS", confidence: 0.90, explanation: "Display system status" },
  "how is the system": { command: "WRKSYSSTS", confidence: 0.85, explanation: "Display system status" },
  
  // Messages
  "display messages": { command: "DSPMSG", confidence: 0.90, explanation: "Display system messages" },
  "show messages": { command: "DSPMSG", confidence: 0.90, explanation: "Display system messages" },
  "check messages": { command: "DSPMSG", confidence: 0.85, explanation: "Display system messages" },
  "any errors": { command: "DSPMSG", confidence: 0.80, explanation: "Display system messages to check for errors" },
  
  // Libraries
  "list libraries": { command: "DSPLIBL", confidence: 0.90, explanation: "Display library list" },
  "show library list": { command: "DSPLIBL", confidence: 0.95, explanation: "Display library list" },
  "what libraries": { command: "DSPLIBL", confidence: 0.85, explanation: "Display library list" },
  
  // Objects
  "work with objects": { command: "WRKOBJ", confidence: 0.90, explanation: "Work with objects in a library" },
  "list objects": { command: "WRKOBJ", confidence: 0.85, explanation: "Work with objects in a library" },
  
  // Spooled Files
  "work with spooled files": { command: "WRKSPLF", confidence: 0.95, explanation: "Work with spooled files" },
  "show spool files": { command: "WRKSPLF", confidence: 0.90, explanation: "Work with spooled files" },
  "list spools": { command: "WRKSPLF", confidence: 0.85, explanation: "Work with spooled files" },
  
  // Job Management
  "work with job": { command: "WRKJOB", confidence: 0.90, explanation: "Work with a specific job" },
  "show job details": { command: "WRKJOB", confidence: 0.85, explanation: "Work with a specific job" },
  "work with submitted jobs": { command: "WRKSBMJOB", confidence: 0.95, explanation: "Work with submitted jobs" },
  "display job log": { command: "DSPJOBLOG", confidence: 0.90, explanation: "Display job log" },
  "show job log": { command: "DSPJOBLOG", confidence: 0.90, explanation: "Display job log" }
};

/**
 * Pattern-based mappings for more flexible matching
 */
const PATTERN_MAPPINGS: Array<{
  pattern: RegExp;
  mapping: CommandMapping;
}> = [
  // System performance
  {
    pattern: /system.*(slow|performance|speed|cpu)/i,
    mapping: { command: "WRKSYSSTS", confidence: 0.85, explanation: "Check system performance" }
  },
  {
    pattern: /(check|show|display).*(disk|storage|space)/i,
    mapping: { command: "WRKSYSSTS", confidence: 0.80, explanation: "Check disk usage in system status" }
  },
  
  // Job queries
  {
    pattern: /(find|search|show).*(job|jobs).*user/i,
    mapping: { command: "WRKACTJOB", confidence: 0.80, explanation: "Find jobs for a specific user" }
  },
  {
    pattern: /(active|running).*(job|jobs)/i,
    mapping: { command: "WRKACTJOB", confidence: 0.85, explanation: "Display active jobs" }
  },
  {
    pattern: /job.*(detail|info|information)/i,
    mapping: { command: "WRKJOB", confidence: 0.80, explanation: "Display job details" }
  },
  
  // Error checking
  {
    pattern: /(error|problem|issue|fail).*(message|log)/i,
    mapping: { command: "DSPMSG", confidence: 0.80, explanation: "Check for error messages" }
  },
  {
    pattern: /(recent|latest).*(error|message)/i,
    mapping: { command: "DSPMSG", confidence: 0.85, explanation: "Display recent messages" }
  },
  
  // Library operations
  {
    pattern: /(show|display|list).*(librar|lib)/i,
    mapping: { command: "DSPLIBL", confidence: 0.85, explanation: "Display library list" }
  },
  {
    pattern: /object.*in.*librar/i,
    mapping: { command: "WRKOBJ", confidence: 0.80, explanation: "Work with objects in library" }
  },
  
  // Spool files
  {
    pattern: /(spool|print|output).*(file|queue)/i,
    mapping: { command: "WRKSPLF", confidence: 0.80, explanation: "Work with spooled files" }
  }
];

/**
 * IBM i terminology keywords for context
 */
const IBMI_KEYWORDS = [
  'job', 'jobs', 'library', 'libraries', 'object', 'objects',
  'spool', 'spools', 'subsystem', 'subsystems', 'queue', 'queues',
  'message', 'messages', 'log', 'logs', 'system', 'status'
];

/**
 * Map natural language input to IBM i command
 */
export function mapNaturalLanguageToCommand(userInput: string): CommandMapping {
  const normalizedInput = userInput.toLowerCase().trim();
  
  logger.info(`🧠 Analyzing natural language input: "${userInput}"`);
  
  // Try exact phrase match first
  if (PHRASE_MAPPINGS[normalizedInput]) {
    const mapping = PHRASE_MAPPINGS[normalizedInput];
    logger.info(`✅ Exact match found: ${mapping.command} (confidence: ${mapping.confidence})`);
    return mapping;
  }
  
  // Try pattern matching
  for (const { pattern, mapping } of PATTERN_MAPPINGS) {
    if (pattern.test(userInput)) {
      logger.info(`✅ Pattern match found: ${mapping.command} (confidence: ${mapping.confidence})`);
      return mapping;
    }
  }
  
  // Check if input contains IBM i keywords
  const hasIBMiKeywords = IBMI_KEYWORDS.some(keyword => 
    normalizedInput.includes(keyword)
  );
  
  if (hasIBMiKeywords) {
    logger.warn(`⚠️ Input contains IBM i keywords but no specific command match`);
    return {
      confidence: 0.3,
      explanation: "Input appears to be IBM i related but couldn't map to a specific command"
    };
  }
  
  // No match found
  logger.warn(`❌ No command mapping found for: "${userInput}"`);
  return {
    confidence: 0.0,
    explanation: "Could not map input to an IBM i command"
  };
}

/**
 * Get suggestions for partial input
 */
export function getSuggestionsForInput(partialInput: string): Array<{
  phrase: string;
  command: string;
  confidence: number;
}> {
  const normalizedInput = partialInput.toLowerCase().trim();
  const suggestions: Array<{ phrase: string; command: string; confidence: number }> = [];
  
  // Find matching phrases
  for (const [phrase, mapping] of Object.entries(PHRASE_MAPPINGS)) {
    if (phrase.includes(normalizedInput) || normalizedInput.includes(phrase)) {
      suggestions.push({
        phrase,
        command: mapping.command || mapping.tool || 'unknown',
        confidence: mapping.confidence
      });
    }
  }
  
  // Sort by confidence
  suggestions.sort((a, b) => b.confidence - a.confidence);
  
  return suggestions.slice(0, 5); // Return top 5
}

/**
 * Validate if a command is safe to execute
 */
export function isCommandSafe(command: string): {
  safe: boolean;
  reason?: string;
  requiresConfirmation: boolean;
} {
  const destructiveCommands = ['DLTF', 'CLRPFM', 'DLTLIB', 'ENDSYS'];
  const confirmationCommands = ['CHGSYSVAL', 'ENDJOB', 'DLTOBJ'];
  
  const upperCommand = command.toUpperCase();
  
  if (destructiveCommands.some(cmd => upperCommand.includes(cmd))) {
    return {
      safe: false,
      reason: 'This is a destructive command that will permanently delete data',
      requiresConfirmation: true
    };
  }
  
  if (confirmationCommands.some(cmd => upperCommand.includes(cmd))) {
    return {
      safe: true,
      reason: 'This command may affect system operations',
      requiresConfirmation: true
    };
  }
  
  return {
    safe: true,
    requiresConfirmation: false
  };
}

/**
 * Extract parameters from natural language input
 */
export function extractParameters(userInput: string, command: string): Record<string, any> {
  const parameters: Record<string, any> = {};
  
  // Extract user names
  const userMatch = userInput.match(/user\s+(\w+)/i);
  if (userMatch && command === 'WRKACTJOB') {
    parameters.user = userMatch[1].toUpperCase();
  }
  
  // Extract job names
  const jobMatch = userInput.match(/job\s+(\w+)/i);
  if (jobMatch && (command === 'WRKJOB' || command === 'DSPJOBLOG')) {
    parameters.job = jobMatch[1].toUpperCase();
  }
  
  // Extract library names
  const libMatch = userInput.match(/library\s+(\w+)/i);
  if (libMatch && command === 'WRKOBJ') {
    parameters.library = libMatch[1].toUpperCase();
  }
  
  return parameters;
}

// Made with Bob
