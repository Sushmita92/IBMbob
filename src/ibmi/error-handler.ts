/**
 * IBM i Error Handler
 * 
 * Handles error detection and parsing from IBM i screens.
 * Recognizes error codes (CPF, MCH, SQL, RNX) and extracts error messages.
 */

import { logger } from '../utils/logger.js';
import type { ScreenContent } from '../types.js';

/**
 * Error information extracted from screen
 */
export interface ErrorInfo {
  hasError: boolean;
  errorCode?: string;
  errorMessage?: string;
  severity: 'error' | 'warning' | 'info' | 'none';
}

/**
 * Known IBM i error code prefixes from skills config
 */
const ERROR_CODE_PATTERNS = [
  /CPF\d{4}/i,  // CPF errors (Control Program Facility)
  /MCH\d{4}/i,  // MCH errors (Machine errors)
  /SQL\d{4}/i,  // SQL errors
  /RNX\d{4}/i,  // RNX errors (Runtime errors)
];

/**
 * Check if command resulted in error
 * 
 * @param screenContent - Screen content to check
 * @returns true if error detected
 */
export function isCommandError(screenContent: string): boolean {
  // Check for error codes in the content
  for (const pattern of ERROR_CODE_PATTERNS) {
    if (pattern.test(screenContent)) {
      logger.debug(`Error code pattern matched: ${pattern}`);
      return true;
    }
  }
  
  // Check for common error indicators
  const errorIndicators = [
    /error/i,
    /failed/i,
    /not found/i,
    /not authorized/i,
    /invalid/i,
  ];
  
  for (const indicator of errorIndicators) {
    if (indicator.test(screenContent)) {
      logger.debug(`Error indicator matched: ${indicator}`);
      return true;
    }
  }
  
  return false;
}

/**
 * Parse error message from screen content
 * 
 * @param screenContent - Full screen content or message line
 * @returns Structured error information
 */
export function parseErrorMessage(screenContent: string): ErrorInfo {
  logger.debug('Parsing error message from screen content');
  
  // Check for error codes
  for (const pattern of ERROR_CODE_PATTERNS) {
    const match = screenContent.match(pattern);
    if (match) {
      const errorCode = match[0];
      logger.info(`Error code detected: ${errorCode}`);
      
      // Try to extract the full error message
      // Error messages typically appear on the same line or following lines
      const lines = screenContent.split('\n');
      let errorMessage = '';
      
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(errorCode)) {
          // Found the line with error code
          errorMessage = lines[i].trim();
          
          // Check if there's more context in following lines
          if (i + 1 < lines.length) {
            const nextLine = lines[i + 1].trim();
            if (nextLine && !nextLine.match(/^[A-Z]+\d+/)) {
              errorMessage += ' ' + nextLine;
            }
          }
          break;
        }
      }
      
      return {
        hasError: true,
        errorCode,
        errorMessage: errorMessage || `Error ${errorCode} occurred`,
        severity: determineSeverity(errorCode),
      };
    }
  }
  
  // Check for error indicators without specific codes
  if (isCommandError(screenContent)) {
    return {
      hasError: true,
      errorMessage: extractGenericError(screenContent),
      severity: 'error',
    };
  }
  
  return {
    hasError: false,
    severity: 'none',
  };
}

/**
 * Get error details from screen
 * 
 * @param screenContent - Screen content to parse
 * @returns Detailed error information
 */
export function getErrorDetails(screenContent: string): ErrorInfo {
  return parseErrorMessage(screenContent);
}

/**
 * Parse error from message line (line 24)
 * 
 * @param messageLine - The message line content
 * @returns Error information
 */
export function parseMessageLineError(messageLine: string): ErrorInfo {
  logger.debug(`Parsing message line: "${messageLine}"`);
  
  if (!messageLine || messageLine.trim().length === 0) {
    return {
      hasError: false,
      severity: 'none',
    };
  }
  
  return parseErrorMessage(messageLine);
}

/**
 * Determine error severity based on error code
 * 
 * @param errorCode - The error code (e.g., CPF1234)
 * @returns Severity level
 */
function determineSeverity(errorCode: string): 'error' | 'warning' | 'info' {
  // CPF errors are typically serious
  if (errorCode.startsWith('CPF')) {
    return 'error';
  }
  
  // MCH errors are machine/hardware errors - serious
  if (errorCode.startsWith('MCH')) {
    return 'error';
  }
  
  // SQL errors vary in severity
  if (errorCode.startsWith('SQL')) {
    return 'error';
  }
  
  // RNX errors are runtime errors
  if (errorCode.startsWith('RNX')) {
    return 'error';
  }
  
  return 'warning';
}

/**
 * Extract generic error message when no specific code is found
 * 
 * @param screenContent - Screen content
 * @returns Error message
 */
function extractGenericError(screenContent: string): string {
  const lines = screenContent.split('\n');
  
  // Look for lines containing error indicators
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 0 && 
        (trimmed.toLowerCase().includes('error') ||
         trimmed.toLowerCase().includes('failed') ||
         trimmed.toLowerCase().includes('not found') ||
         trimmed.toLowerCase().includes('not authorized'))) {
      return trimmed;
    }
  }
  
  return 'An error occurred';
}

/**
 * Check if screen shows successful command completion
 * 
 * @param screen - Screen content object
 * @returns true if command completed successfully
 */
export function isCommandSuccess(screen: ScreenContent): boolean {
  const messageLine = screen.message_line.toLowerCase();
  
  // Check for success indicators
  const successIndicators = [
    'completed',
    'successful',
    'normal end',
    'command completed',
  ];
  
  for (const indicator of successIndicators) {
    if (messageLine.includes(indicator)) {
      return true;
    }
  }
  
  // If no error detected and message line is not empty, consider it success
  if (!isCommandError(screen.content) && messageLine.trim().length > 0) {
    return true;
  }
  
  return false;
}

// Made with Bob