/**
 * PowerShell execution utilities
 */

import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { logger } from './logger.js';
import type { PowerShellResult } from '../types.js';

const execAsync = promisify(exec);

/**
 * Execute a PowerShell script file with arguments
 */
export async function executePowerShellScript(
  scriptPath: string,
  args: Record<string, string | boolean> = {}
): Promise<PowerShellResult> {
  const argString = Object.entries(args)
    .map(([key, value]) => {
      if (typeof value === 'boolean') {
        return value ? `-${key}` : '';
      }
      // Escape quotes in the value
      const escapedValue = String(value).replace(/"/g, '`"');
      return `-${key} "${escapedValue}"`;
    })
    .filter(Boolean)
    .join(' ');

  const command = `powershell.exe -ExecutionPolicy Bypass -File "${scriptPath}" ${argString}`;

  logger.debug('Executing PowerShell command:', command);

  try {
    const { stdout, stderr } = await execAsync(command, {
      windowsHide: true,
      timeout: 30000, // 30 second timeout
    });

    logger.debug('PowerShell stdout:', stdout);
    if (stderr) {
      logger.warn('PowerShell stderr:', stderr);
    }

    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: 0,
    };
  } catch (error: any) {
    logger.error('PowerShell execution error:', error);
    return {
      stdout: error.stdout || '',
      stderr: error.stderr || error.message,
      exitCode: error.code || 1,
    };
  }
}

/**
 * Execute a PowerShell command directly
 */
export async function executePowerShellCommand(
  command: string
): Promise<PowerShellResult> {
  const fullCommand = `powershell.exe -ExecutionPolicy Bypass -Command "${command.replace(/"/g, '`"')}"`;

  logger.debug('Executing PowerShell command:', fullCommand);

  try {
    const { stdout, stderr } = await execAsync(fullCommand, {
      windowsHide: true,
      timeout: 30000,
    });

    logger.debug('PowerShell stdout:', stdout);
    if (stderr) {
      logger.warn('PowerShell stderr:', stderr);
    }

    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: 0,
    };
  } catch (error: any) {
    logger.error('PowerShell execution error:', error);
    return {
      stdout: error.stdout || '',
      stderr: error.stderr || error.message,
      exitCode: error.code || 1,
    };
  }
}

// Made with Bob
