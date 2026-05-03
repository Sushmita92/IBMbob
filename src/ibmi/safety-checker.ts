/**
 * IBM i Safety Checker
 * 
 * Checks commands for safety concerns before execution.
 * Implements rules from config/rules.json safety section.
 */

import { logger } from '../utils/logger.js';
import { getRule } from '../utils/config.js';

/**
 * Safety check result
 */
export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
  requiresConfirmation: boolean;
  warnings: string[];
}

/**
 * Check if command is destructive
 * 
 * @param command - CL command to check
 * @returns true if command is destructive
 */
export function isDestructiveCommand(command: string): boolean {
  const destructiveCommands = getRule('safety.destructiveCommands') as string[];
  
  if (!destructiveCommands || !Array.isArray(destructiveCommands)) {
    logger.warn('No destructive commands list found in rules');
    return false;
  }
  
  const commandUpper = command.toUpperCase().trim();
  
  // Check if command starts with any destructive command
  for (const destructive of destructiveCommands) {
    if (commandUpper.startsWith(destructive.toUpperCase())) {
      logger.warn(`Destructive command detected: ${destructive}`);
      return true;
    }
  }
  
  return false;
}

/**
 * Check if command requires confirmation
 * 
 * @param command - CL command to check
 * @returns true if command requires confirmation
 */
export function requiresConfirmation(command: string): boolean {
  const requireConfirmCommands = getRule('safety.requireConfirmation') as string[];
  
  if (!requireConfirmCommands || !Array.isArray(requireConfirmCommands)) {
    logger.warn('No require confirmation list found in rules');
    return false;
  }
  
  const commandUpper = command.toUpperCase().trim();
  
  // Check if command starts with any command requiring confirmation
  for (const requireConfirm of requireConfirmCommands) {
    if (commandUpper.startsWith(requireConfirm.toUpperCase())) {
      logger.info(`Command requires confirmation: ${requireConfirm}`);
      return true;
    }
  }
  
  return false;
}

/**
 * Get warnings for command
 * 
 * @param command - CL command to check
 * @returns Array of warning messages
 */
export function getCommandWarnings(command: string): string[] {
  const warnings: string[] = [];
  const warnBefore = getRule('safety.warnBefore') as string[];
  
  if (!warnBefore || !Array.isArray(warnBefore)) {
    return warnings;
  }
  
  const commandUpper = command.toUpperCase();
  
  // Check for warning categories
  if (warnBefore.includes('production_libraries')) {
    if (commandUpper.includes('QGPL') || 
        commandUpper.includes('QSYS') ||
        commandUpper.includes('PROD')) {
      warnings.push('Command may affect production libraries');
    }
  }
  
  if (warnBefore.includes('system_values')) {
    if (commandUpper.includes('SYSVAL') || commandUpper.includes('CHGSYSVAL')) {
      warnings.push('Command may modify system values');
    }
  }
  
  if (warnBefore.includes('job_termination')) {
    if (commandUpper.includes('ENDJOB') || 
        commandUpper.includes('ENDSBSJOB') ||
        commandUpper.includes('ENDSYS')) {
      warnings.push('Command may terminate jobs or system');
    }
  }
  
  if (warnBefore.includes('data_modification')) {
    if (commandUpper.includes('DLT') || 
        commandUpper.includes('CLR') ||
        commandUpper.includes('RMV')) {
      warnings.push('Command may modify or delete data');
    }
  }
  
  return warnings;
}

/**
 * Perform comprehensive safety check on command
 * 
 * @param command - CL command to check
 * @returns Safety check result
 */
export function checkCommandSafety(command: string): SafetyCheckResult {
  logger.info(`Performing safety check on command: ${command}`);
  
  const warnings = getCommandWarnings(command);
  const isDestructive = isDestructiveCommand(command);
  const needsConfirmation = requiresConfirmation(command);
  
  // Log all findings
  if (warnings.length > 0) {
    logger.warn('Command warnings:', warnings);
  }
  
  if (isDestructive) {
    logger.error('DESTRUCTIVE COMMAND DETECTED');
    return {
      safe: false,
      reason: 'Command is marked as destructive and cannot be executed without explicit user approval',
      requiresConfirmation: true,
      warnings,
    };
  }
  
  if (needsConfirmation) {
    logger.warn('Command requires confirmation');
    return {
      safe: true,
      requiresConfirmation: true,
      warnings,
    };
  }
  
  if (warnings.length > 0) {
    logger.info('Command has warnings but is safe to execute');
    return {
      safe: true,
      requiresConfirmation: false,
      warnings,
    };
  }
  
  // No safety concerns
  logger.info('Command passed safety check');
  return {
    safe: true,
    requiresConfirmation: false,
    warnings: [],
  };
}

/**
 * Check if command is read-only (safe)
 * 
 * @param command - CL command to check
 * @returns true if command is read-only
 */
export function isReadOnlyCommand(command: string): boolean {
  const commandUpper = command.toUpperCase().trim();
  
  // List of known read-only command prefixes
  const readOnlyPrefixes = [
    'DSP',    // Display commands
    'WRK',    // Work with commands (mostly read-only)
    'PRTF',   // Print file commands
    'RUNQRY', // Run query
    'WRKQRY', // Work with query
  ];
  
  for (const prefix of readOnlyPrefixes) {
    if (commandUpper.startsWith(prefix)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Get safety recommendation for command
 * 
 * @param command - CL command to check
 * @returns Recommendation message
 */
export function getSafetyRecommendation(command: string): string {
  const safetyCheck = checkCommandSafety(command);
  
  if (!safetyCheck.safe) {
    return `⛔ BLOCKED: ${safetyCheck.reason}`;
  }
  
  if (safetyCheck.requiresConfirmation) {
    return '⚠️ CAUTION: This command requires user confirmation before execution';
  }
  
  if (safetyCheck.warnings.length > 0) {
    return `⚠️ WARNING: ${safetyCheck.warnings.join('; ')}`;
  }
  
  if (isReadOnlyCommand(command)) {
    return '✅ SAFE: Read-only command';
  }
  
  return '✅ SAFE: No safety concerns detected';
}

/**
 * Prompt user for confirmation (for MCP context)
 *
 * In MCP context, we cannot directly prompt the user, so we return false
 * and require explicit user approval through the tool parameters.
 *
 * @param command - Command requiring confirmation
 * @param reason - Reason for requiring confirmation
 * @returns Promise<boolean> - Always returns false in MCP context
 */
export async function promptForConfirmation(
  command: string,
  reason: string
): Promise<boolean> {
  logger.warn('⚠️ CONFIRMATION REQUIRED');
  logger.warn(`Command: ${command}`);
  logger.warn(`Reason: ${reason}`);
  logger.warn('In MCP context, user must explicitly approve destructive commands');
  logger.warn('This command will NOT be executed without explicit user approval');
  
  // In MCP context, we cannot prompt the user directly
  // The user must explicitly approve destructive commands through tool parameters
  // or by using a confirmation flag
  return false;
}

/**
 * Check if command affects production data
 *
 * @param command - CL command to check
 * @returns boolean - true if command may affect production
 */
export function affectsProduction(command: string): boolean {
  const warnBefore = getRule('safety.warnBefore') as string[];
  
  if (!warnBefore || !Array.isArray(warnBefore)) {
    return false;
  }
  
  const commandUpper = command.toUpperCase();
  
  // Check for production library indicators
  if (warnBefore.includes('production_libraries')) {
    const productionPatterns = [
      /QGPL/i,
      /QSYS/i,
      /PROD/i,
      /PRODUCTION/i,
      /\bPRD\b/i,
    ];
    
    for (const pattern of productionPatterns) {
      if (pattern.test(commandUpper)) {
        logger.warn(`Command may affect production: ${pattern}`);
        return true;
      }
    }
  }
  
  // Check for data modification on production
  if (warnBefore.includes('data_modification')) {
    const dataModPatterns = [
      /DLT.*PROD/i,
      /CLR.*PROD/i,
      /RMV.*PROD/i,
    ];
    
    for (const pattern of dataModPatterns) {
      if (pattern.test(commandUpper)) {
        logger.warn(`Command modifies production data: ${pattern}`);
        return true;
      }
    }
  }
  
  return false;
}

/**
 * Validate command before execution
 * Comprehensive pre-execution validation
 *
 * @param command - CL command to validate
 * @param allowDestructive - Whether to allow destructive commands (default: false)
 * @returns Validation result with detailed information
 */
export function validateCommand(
  command: string,
  allowDestructive: boolean = false
): {
  valid: boolean;
  safetyCheck: SafetyCheckResult;
  recommendation: string;
  shouldExecute: boolean;
} {
  const safetyCheck = checkCommandSafety(command);
  const recommendation = getSafetyRecommendation(command);
  
  // Determine if command should be executed
  let shouldExecute = true;
  let valid = true;
  
  if (!safetyCheck.safe) {
    // Destructive command
    if (!allowDestructive) {
      shouldExecute = false;
      valid = false;
      logger.error('Command blocked: Destructive command without explicit approval');
    } else {
      logger.warn('Destructive command allowed by explicit approval');
    }
  } else if (safetyCheck.requiresConfirmation) {
    // Requires confirmation
    logger.warn('Command requires confirmation before execution');
  }
  
  return {
    valid,
    safetyCheck,
    recommendation,
    shouldExecute,
  };
}

/**
 * Request user confirmation for dangerous operations
 * Returns structured confirmation request for AI assistant
 *
 * @param command - Command requiring confirmation
 * @param impact - Description of the impact
 * @returns Promise<boolean> - Always false, requires explicit approval
 */
export async function requestConfirmation(
  command: string,
  impact: string
): Promise<boolean> {
  logger.warn(`⚠️ CONFIRMATION REQUIRED: ${command}`);
  logger.warn(`Impact: ${impact}`);
  logger.warn(`User must explicitly approve this operation`);
  
  // MCP server cannot directly prompt user
  // AI assistant should prompt user and get explicit approval
  return false;
}

/**
 * Generate confirmation message for AI assistant
 * Creates a user-friendly confirmation prompt
 *
 * @param command - Command to confirm
 * @returns Formatted confirmation message
 */
export function generateConfirmationMessage(command: string): string {
  const safetyCheck = checkCommandSafety(command);
  
  if (!safetyCheck.safe) {
    return `⚠️ **WARNING**: \`${command}\` is a **DESTRUCTIVE** operation that will permanently delete data.\n\n` +
           `**Impact**: ${safetyCheck.reason}\n\n` +
           `**Warnings**:\n${safetyCheck.warnings.map(w => `  • ${w}`).join('\n')}\n\n` +
           `❗ **This operation cannot be undone.**\n\n` +
           `Please confirm you want to proceed by explicitly approving this command.`;
  }
  
  if (safetyCheck.requiresConfirmation) {
    let message = `⚠️ **CAUTION**: \`${command}\` requires confirmation as it may affect system operations.\n\n`;
    
    if (safetyCheck.warnings.length > 0) {
      message += `**Warnings**:\n${safetyCheck.warnings.map(w => `  • ${w}`).join('\n')}\n\n`;
    }
    
    message += `Please confirm you want to execute this command.`;
    return message;
  }
  
  return `Please confirm you want to execute: \`${command}\``;
}

/**
 * Get detailed safety information for AI context
 * Provides comprehensive safety details for AI decision-making
 *
 * @param command - Command to analyze
 * @returns Detailed safety information
 */
export function getSafetyInfo(command: string): {
  command: string;
  isDestructive: boolean;
  requiresConfirmation: boolean;
  isReadOnly: boolean;
  affectsProduction: boolean;
  warnings: string[];
  recommendation: string;
  confirmationMessage: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
} {
  const safetyCheck = checkCommandSafety(command);
  const isDestructive = isDestructiveCommand(command);
  const needsConfirmation = requiresConfirmation(command);
  const isReadOnly = isReadOnlyCommand(command);
  const isProd = affectsProduction(command);
  const recommendation = getSafetyRecommendation(command);
  const confirmationMessage = generateConfirmationMessage(command);
  
  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' | 'critical';
  if (isDestructive) {
    riskLevel = 'critical';
  } else if (isProd) {
    riskLevel = 'high';
  } else if (needsConfirmation) {
    riskLevel = 'medium';
  } else if (isReadOnly) {
    riskLevel = 'low';
  } else {
    riskLevel = safetyCheck.warnings.length > 0 ? 'medium' : 'low';
  }
  
  return {
    command,
    isDestructive,
    requiresConfirmation: needsConfirmation,
    isReadOnly,
    affectsProduction: isProd,
    warnings: safetyCheck.warnings,
    recommendation,
    confirmationMessage,
    riskLevel
  };
}

/**
 * Format safety information for display
 * Creates a formatted safety report for users
 *
 * @param command - Command to analyze
 * @returns Formatted safety report
 */
export function formatSafetyReport(command: string): string {
  const info = getSafetyInfo(command);
  
  let report = `🔒 **Safety Analysis for**: \`${command}\`\n\n`;
  
  // Risk level indicator
  const riskEmoji = {
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    critical: '🔴'
  };
  report += `**Risk Level**: ${riskEmoji[info.riskLevel]} ${info.riskLevel.toUpperCase()}\n\n`;
  
  // Properties
  report += `**Properties**:\n`;
  report += `  • Destructive: ${info.isDestructive ? '❌ Yes' : '✅ No'}\n`;
  report += `  • Read-Only: ${info.isReadOnly ? '✅ Yes' : '❌ No'}\n`;
  report += `  • Affects Production: ${info.affectsProduction ? '⚠️ Yes' : '✅ No'}\n`;
  report += `  • Requires Confirmation: ${info.requiresConfirmation ? '⚠️ Yes' : '✅ No'}\n\n`;
  
  // Warnings
  if (info.warnings.length > 0) {
    report += `**Warnings**:\n`;
    for (const warning of info.warnings) {
      report += `  ⚠️ ${warning}\n`;
    }
    report += `\n`;
  }
  
  // Recommendation
  report += `**Recommendation**: ${info.recommendation}\n`;
  
  return report;
}

// Made with Bob