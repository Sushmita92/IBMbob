/**
 * Launch IBM i Session Tool
 *
 * This tool launches an IBM i Access Client Solutions (ACS) session
 * and optionally performs automated login.
 */

import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from '../utils/logger.js';
import { executePowerShellScript } from '../utils/powershell.js';
import { isSignOnScreen } from '../utils/login-detector.js';
import { readScreen } from '../automation/screen-reader.js';
import { sendKeys } from './send-keys.js';
import type { SessionsConfig, SessionConfig, LaunchSessionResult } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// When compiled, this file is at dist/tools/launch-session.js
// So we need to go up 2 levels to reach project root
const PROJECT_ROOT = join(__dirname, '..', '..');

/**
 * Load session configuration
 */
async function loadSessionConfig(): Promise<SessionsConfig> {
  const configPath = join(PROJECT_ROOT, 'config', 'sessions.json');
  const configData = await readFile(configPath, 'utf-8');
  return JSON.parse(configData);
}

/**
 * Get session by name
 */
async function getSession(sessionName?: string): Promise<SessionConfig> {
  const config = await loadSessionConfig();
  
  const targetSession = sessionName || config.defaultSession;
  if (!targetSession) {
    throw new Error('No session name provided and no default session configured');
  }

  const session = config.sessions.find(s => s.name === targetSession);
  if (!session) {
    throw new Error(`Session not found: ${targetSession}`);
  }

  return session;
}

/**
 * Launch IBM i session
 */
export async function launchIBMiSession(
  sessionName?: string,
  username?: string,
  password?: string,
  autoLogin?: boolean
): Promise<LaunchSessionResult> {
  try {
    logger.info('Launching IBM i session:', sessionName || 'default');

    // Get session configuration
    const session = await getSession(sessionName);
    logger.debug('Session config:', session);

    // Determine credentials
    const user = username || session.defaultUsername;
    const pass = password || session.defaultPassword;
    const shouldAutoLogin = autoLogin ?? session.autoLogin ?? false;

    // Prepare PowerShell script arguments
    const scriptPath = join(PROJECT_ROOT, 'scripts', 'launch-acs.ps1');
    const args: Record<string, string | boolean> = {
      SessionFile: session.sessionFile,
    };

    if (shouldAutoLogin && user && pass) {
      args.Username = user;
      args.Password = pass;
      args.AutoLogin = true;
      logger.info('Auto-login enabled');
    } else {
      logger.info('Auto-login disabled');
    }

    // Execute PowerShell script
    logger.debug('Executing launch script:', scriptPath);
    const result = await executePowerShellScript(scriptPath, args);

    if (result.exitCode !== 0) {
      logger.error('PowerShell script failed:', result.stderr);
      return {
        success: false,
        error: result.stderr || 'Failed to launch session',
      };
    }

    // Parse JSON output from PowerShell
    let launchResult: LaunchSessionResult;
    try {
      launchResult = JSON.parse(result.stdout);
      logger.info('Session launched successfully:', launchResult);
    } catch (parseError) {
      logger.error('Failed to parse PowerShell output:', result.stdout);
      return {
        success: false,
        error: 'Failed to parse launch result',
      };
    }

    // If auto-login is enabled, handle the Sign On screen
    if (shouldAutoLogin && launchResult.success && launchResult.windowHandle && user && pass) {
      logger.info('Auto-login enabled, waiting for Sign On screen...');
      
      // Get timing configuration
      const timing = session.timing || {};
      const loginDelay = timing.loginDelay || 3000;
      const keystrokeDelay = timing.keystrokeDelay || 500;
      
      // Wait for the sign-on screen to fully render
      await new Promise(resolve => setTimeout(resolve, 8000));
      
      try {
        // Loop to handle multiple sign-on screens (ACS sign-on + IBM i system sign-on)
        const maxAttempts = 5;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          // Don't pass windowHandle - let the capture script find the active ACS window
          const screen = await readScreen(undefined, false, false);
          const screenContent = screen.content;
          
          process.stderr.write(`\n[DEBUG] Screen attempt ${attempt}, content (first 300 chars): ${screenContent.substring(0, 300)}\n`);
          process.stderr.write(`[DEBUG] isSignOnScreen: ${isSignOnScreen(screenContent)}\n`);
          
          // If content is empty/blank, wait more and retry
          if (screenContent.trim().length === 0) {
            process.stderr.write(`[DEBUG] Screen is blank, waiting 5 more seconds...\n`);
            await new Promise(resolve => setTimeout(resolve, 5000));
            continue;
          }
          
          if (!isSignOnScreen(screenContent)) {
            logger.info(`Login successful after ${attempt - 1} sign-on(s)!`);
            launchResult.message = `${launchResult.message} - Auto-login completed successfully`;
            break;
          }
          
          if (attempt > maxAttempts) {
            return {
              success: false,
              error: `Login failed - still on Sign On screen after ${maxAttempts} attempts`,
              processId: launchResult.processId,
              windowHandle: launchResult.windowHandle,
            };
          }
          
          logger.info(`Sign On screen detected (attempt ${attempt}/${maxAttempts}), entering credentials...`);
          
          // Enter username (no handle - send to active foreground window)
          await sendKeys(user, undefined, keystrokeDelay);
          logger.debug('Username entered');
          
          // Tab to password field
          await new Promise(resolve => setTimeout(resolve, keystrokeDelay));
          await sendKeys('{TAB}', undefined, keystrokeDelay);
          logger.debug('Tabbed to password field');
          
          // Enter password
          await new Promise(resolve => setTimeout(resolve, keystrokeDelay));
          await sendKeys(pass, undefined, keystrokeDelay);
          logger.debug('Password entered');
          
          // Press Enter to submit
          await new Promise(resolve => setTimeout(resolve, keystrokeDelay));
          await sendKeys('{ENTER}', undefined, keystrokeDelay);
          logger.info(`Credentials submitted (attempt ${attempt}), waiting for next screen...`);
          
          // Wait for screen to transition (5 seconds to allow system processing)
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      } catch (error: any) {
        logger.error('Error during auto-login:', error);
        return {
          success: false,
          error: `Auto-login failed: ${error.message}`,
          processId: launchResult.processId,
          windowHandle: launchResult.windowHandle,
        };
      }
    }

    return launchResult;
  } catch (error: any) {
    logger.error('Error launching session:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * MCP Tool Definition for launch_ibmi_session
 */
export const launchSessionTool = {
  name: 'launch_ibmi_session',
  description: 'Launch an IBM i Access Client Solutions (ACS) 5250 emulator session with optional automated login',
  inputSchema: {
    type: 'object',
    properties: {
      session_name: {
        type: 'string',
        description: 'Name of the configured session to launch (e.g., "system_Name"). If not provided, uses the default session.',
      },
      username: {
        type: 'string',
        description: 'Username for automated login. If not provided, uses the session default.',
      },
      password: {
        type: 'string',
        description: 'Password for automated login. If not provided, uses the session default.',
      },
      auto_login: {
        type: 'boolean',
        description: 'Whether to perform automated login. Defaults to session configuration.',
      },
    },
  },
};

/**
 * MCP Tool Handler for launch_ibmi_session
 */
export async function handleLaunchSession(args: any): Promise<any> {
  const result = await launchIBMiSession(
    args.session_name,
    args.username,
    args.password,
    args.auto_login
  );

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

// Made with Bob
