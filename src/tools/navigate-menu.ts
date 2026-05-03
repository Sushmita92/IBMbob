/**
 * Navigate Menu Tool
 * 
 * Navigates IBM i menu system using GO commands and menu options.
 */

import { logger } from '../utils/logger.js';
import { sendKeys } from './send-keys.js';
import { readScreen } from '../automation/screen-reader.js';
import { waitForScreenChange, waitForTitle } from '../utils/screen-poller.js';
import { executeOnCommandLine } from '../ibmi/command-line.js';

/**
 * Navigate to a menu path
 * 
 * @param menuPath - Array of menu names to navigate (e.g., ["MAIN", "PROGRAM"])
 * @param windowHandle - Window handle of the ACS session
 * @param optionNumbers - Optional menu option numbers to select
 * @returns Navigation result
 */
export async function navigateMenu(
  menuPath: string[],
  windowHandle?: number,
  optionNumbers?: string[]
): Promise<{
  success: boolean;
  current_screen: string;
  path_taken: string[];
  message: string;
}> {
  logger.info(`Navigate menu request: ${menuPath.join(' -> ')}`);
  
  try {
    // Validate inputs
    if (!menuPath || menuPath.length === 0) {
      return {
        success: false,
        current_screen: '',
        path_taken: [],
        message: 'Menu path cannot be empty',
      };
    }
    
    if (!windowHandle) {
      return {
        success: false,
        current_screen: '',
        path_taken: [],
        message: 'Window handle is required. Please launch a session first.',
      };
    }
    
    const pathTaken: string[] = [];
    
    // Navigate through each menu in the path
    for (let i = 0; i < menuPath.length; i++) {
      const menu = menuPath[i];
      logger.info(`Navigating to menu: ${menu}`);
      
      // Use GO command to navigate to menu
      const goCommand = `GO ${menu}`;
      logger.debug(`Executing: ${goCommand}`);
      
      const result = await executeOnCommandLine(windowHandle, goCommand, 15000);
      
      if (!result.success) {
        logger.error(`Failed to navigate to menu ${menu}: ${result.error}`);
        return {
          success: false,
          current_screen: result.output,
          path_taken: pathTaken,
          message: `Failed to navigate to menu ${menu}: ${result.error}`,
        };
      }
      
      // Wait for menu to load
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Verify menu appeared
      const screen = await readScreen(windowHandle, false, false);
      
      // Check if we're on a menu screen
      if (!isMenuScreen(screen.content)) {
        logger.warn(`Screen does not appear to be a menu after GO ${menu}`);
      }
      
      pathTaken.push(menu);
      logger.info(`Successfully navigated to ${menu}`);
    }
    
    // If option numbers provided, select them
    if (optionNumbers && optionNumbers.length > 0) {
      logger.info(`Selecting menu options: ${optionNumbers.join(', ')}`);
      
      for (const option of optionNumbers) {
        logger.debug(`Selecting option: ${option}`);
        
        // Type the option number
        const typeResult = await sendKeys(option, windowHandle);
        if (!typeResult.success) {
          return {
            success: false,
            current_screen: '',
            path_taken: pathTaken,
            message: `Failed to type option ${option}: ${typeResult.error}`,
          };
        }
        
        // Press ENTER
        const enterResult = await sendKeys('{ENTER}', windowHandle);
        if (!enterResult.success) {
          return {
            success: false,
            current_screen: '',
            path_taken: pathTaken,
            message: `Failed to press ENTER for option ${option}: ${enterResult.error}`,
          };
        }
        
        // Wait for screen to change
        const changeResult = await waitForScreenChange(windowHandle, 10000);
        if (!changeResult.success) {
          logger.warn(`Screen did not change after selecting option ${option}`);
        }
        
        pathTaken.push(`Option ${option}`);
      }
    }
    
    // Read final screen
    const finalScreen = await readScreen(windowHandle, false, false);
    
    logger.info(`Menu navigation completed. Path: ${pathTaken.join(' -> ')}`);
    
    return {
      success: true,
      current_screen: finalScreen.content,
      path_taken: pathTaken,
      message: `Successfully navigated to ${pathTaken.join(' -> ')}`,
    };
    
  } catch (error: any) {
    logger.error('Error in navigateMenu:', error);
    return {
      success: false,
      current_screen: '',
      path_taken: [],
      message: error.message,
    };
  }
}

/**
 * Check if screen appears to be a menu
 * 
 * @param screenContent - Screen content to check
 * @returns true if screen appears to be a menu
 */
function isMenuScreen(screenContent: string): boolean {
  const menuIndicators = [
    /select one of the following/i,
    /selection/i,
    /option/i,
    /menu/i,
    /\d+\.\s+/,  // Numbered options like "1. "
  ];
  
  for (const indicator of menuIndicators) {
    if (indicator.test(screenContent)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Go back to previous menu (F3 or F12)
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param useF12 - Use F12 instead of F3 (default: false)
 * @returns true if successful
 */
export async function goBack(
  windowHandle: number,
  useF12: boolean = false
): Promise<boolean> {
  logger.info(`Going back using ${useF12 ? 'F12' : 'F3'}`);
  
  try {
    const key = useF12 ? '{F12}' : '{F3}';
    const result = await sendKeys(key, windowHandle);
    
    if (!result.success) {
      logger.error(`Failed to send ${key}:`, result.error);
      return false;
    }
    
    // Wait for screen to change
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return true;
  } catch (error: any) {
    logger.error('Error in goBack:', error);
    return false;
  }
}

/**
 * Navigate to main menu
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns Navigation result
 */
export async function goToMainMenu(windowHandle: number): Promise<{
  success: boolean;
  current_screen: string;
  message: string;
}> {
  logger.info('Navigating to main menu');
  
  try {
    const result = await executeOnCommandLine(windowHandle, 'GO MAIN', 10000);
    
    if (!result.success) {
      return {
        success: false,
        current_screen: result.output,
        message: `Failed to navigate to main menu: ${result.error}`,
      };
    }
    
    return {
      success: true,
      current_screen: result.output,
      message: 'Successfully navigated to main menu',
    };
  } catch (error: any) {
    logger.error('Error in goToMainMenu:', error);
    return {
      success: false,
      current_screen: '',
      message: error.message,
    };
  }
}

/**
 * MCP Tool Definition for navigate_menu
 */
export const navigateMenuTool = {
  name: 'navigate_menu',
  description: 'Navigate IBM i menu system using GO commands and menu options. Can navigate through multiple menus and select options.',
  inputSchema: {
    type: 'object',
    properties: {
      menu_path: {
        type: 'array',
        items: {
          type: 'string',
        },
        description: 'Array of menu names to navigate through (e.g., ["MAIN", "PROGRAM", "COMPILE"]). Uses GO command for each menu.',
      },
      window_handle: {
        type: 'number',
        description: 'Window handle of the ACS session. Required. Get this from launch_session tool.',
      },
      option_numbers: {
        type: 'array',
        items: {
          type: 'string',
        },
        description: 'Optional array of menu option numbers to select after navigating (e.g., ["1", "2"])',
      },
    },
    required: ['menu_path', 'window_handle'],
  },
};

/**
 * MCP Tool Handler for navigate_menu
 */
export async function handleNavigateMenu(args: any): Promise<any> {
  try {
    const result = await navigateMenu(
      args.menu_path,
      args.window_handle,
      args.option_numbers
    );
    
    // Format the response
    let textOutput = `IBM i Menu Navigation\n`;
    textOutput += `${'='.repeat(80)}\n\n`;
    textOutput += `Status: ${result.success ? '✅ SUCCESS' : '❌ FAILED'}\n`;
    textOutput += `Path Taken: ${result.path_taken.join(' -> ') || '(none)'}\n`;
    textOutput += `Message: ${result.message}\n`;
    textOutput += `\n${'-'.repeat(80)}\n`;
    textOutput += `Current Screen:\n`;
    textOutput += `${'-'.repeat(80)}\n`;
    textOutput += result.current_screen || '(No screen content)';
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
    logger.error('Error in handleNavigateMenu:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error navigating menu: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
}

// Made with Bob