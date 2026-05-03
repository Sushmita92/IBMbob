/**
 * Execute Command Tool
 * 
 * Executes IBM i CL commands using the command line (F21).
 */

import { logger } from '../utils/logger.js';
import { executeOnCommandLine } from '../ibmi/command-line.js';
import { checkCommandSafety, getSafetyRecommendation } from '../ibmi/safety-checker.js';
import { getRule } from '../utils/config.js';

/**
 * Execute a CL command on IBM i
 * 
 * @param command - CL command to execute
 * @param windowHandle - Window handle of the ACS session
 * @param waitForCompletion - Wait for command to complete (default: true)
 * @param timeoutSeconds - Timeout in seconds (default: 30)
 * @returns Command execution result
 */
export async function executeCommand(
  command: string,
  windowHandle?: number,
  waitForCompletion: boolean = true,
  timeoutSeconds: number = 30
): Promise<{
  success: boolean;
  output: string;
  error_message?: string;
  execution_time_ms: number;
  safety_check?: string;
}> {
  const startTime = Date.now();
  logger.info(`Execute command request: ${command}`);
  
  try {
    // Validate command
    if (!command || command.trim().length === 0) {
      return {
        success: false,
        output: '',
        error_message: 'Command cannot be empty',
        execution_time_ms: Date.now() - startTime,
      };
    }
    
    // Perform safety check
    logger.info('Performing safety check...');
    const safetyCheck = checkCommandSafety(command);
    const safetyRecommendation = getSafetyRecommendation(command);
    
    logger.info(`Safety check result: ${safetyRecommendation}`);
    
    // Block destructive commands
    if (!safetyCheck.safe) {
      logger.error('Command blocked by safety check');
      return {
        success: false,
        output: '',
        error_message: safetyCheck.reason || 'Command blocked by safety check',
        execution_time_ms: Date.now() - startTime,
        safety_check: safetyRecommendation,
      };
    }
    
    // Warn about commands requiring confirmation
    if (safetyCheck.requiresConfirmation) {
      logger.warn('Command requires confirmation - proceeding with caution');
    }
    
    // Get window handle if not provided - pass undefined to let commands find the active window
    if (!windowHandle) {
      logger.info('No window handle provided, will use active ACS window');
      windowHandle = undefined;
    }
    
    // Get timeout from config or parameter
    const defaultTimeout = getRule('errorHandling.defaultTimeout') as number || 30000;
    const timeoutMs = timeoutSeconds * 1000 || defaultTimeout;
    
    logger.info(`Executing command with timeout: ${timeoutMs}ms`);
    
    // Execute the command
    const result = await executeOnCommandLine(windowHandle, command, timeoutMs);
    
    // Add safety check info to result
    const finalResult = {
      success: result.success,
      output: result.output,
      error_message: result.error,
      execution_time_ms: result.executionTimeMs,
      safety_check: safetyRecommendation,
    };
    
    if (result.success) {
      logger.info(`Command executed successfully in ${result.executionTimeMs}ms`);
    } else {
      logger.error(`Command failed: ${result.error}`);
    }
    
    return finalResult;
    
  } catch (error: any) {
    logger.error('Error in executeCommand:', error);
    return {
      success: false,
      output: '',
      error_message: error.message,
      execution_time_ms: Date.now() - startTime,
    };
  }
}

/**
 * MCP Tool Definition for execute_command
 */
export const executeCommandTool = {
  name: 'execute_command',
  description: 'Execute an IBM i CL (Control Language) command. Supports common commands like WRKSYSSTS, WRKACTJOB, DSPLIBL, etc. Includes safety checks for destructive operations.',
  inputSchema: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The CL command to execute (e.g., "WRKSYSSTS", "DSPLIBL", "WRKACTJOB")',
      },
      window_handle: {
        type: 'number',
        description: 'Window handle of the ACS session. Required. Get this from launch_session tool.',
      },
      wait_for_completion: {
        type: 'boolean',
        description: 'Wait for command to complete before returning. Default is true.',
      },
      timeout_seconds: {
        type: 'number',
        description: 'Maximum time to wait for command completion in seconds. Default is 30.',
      },
    },
    required: ['command', 'window_handle'],
  },
};

/**
 * MCP Tool Handler for execute_command
 */
export async function handleExecuteCommand(args: any): Promise<any> {
  try {
    const result = await executeCommand(
      args.command,
      args.window_handle,
      args.wait_for_completion ?? true,
      args.timeout_seconds ?? 30
    );
    
    // Format the response
    let textOutput = `IBM i Command Execution\n`;
    textOutput += `${'='.repeat(80)}\n\n`;
    textOutput += `Command: ${args.command}\n`;
    textOutput += `Status: ${result.success ? '✅ SUCCESS' : '❌ FAILED'}\n`;
    textOutput += `Execution Time: ${result.execution_time_ms}ms\n`;
    
    if (result.safety_check) {
      textOutput += `Safety Check: ${result.safety_check}\n`;
    }
    
    if (result.error_message) {
      textOutput += `\nError: ${result.error_message}\n`;
    }
    
    textOutput += `\n${'-'.repeat(80)}\n`;
    textOutput += `Output:\n`;
    textOutput += `${'-'.repeat(80)}\n`;
    textOutput += result.output || '(No output)';
    textOutput += `\n${'-'.repeat(80)}\n`;
    
    return {
      content: [
        {
          type: 'text',
          text: textOutput,
        },
        {
          type: 'text',
          text: `\n\nStructured Result:\n${JSON.stringify(result, null, 2)}`,
        },
      ],
    };
  } catch (error: any) {
    logger.error('Error in handleExecuteCommand:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error executing command: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
}

// Made with Bob