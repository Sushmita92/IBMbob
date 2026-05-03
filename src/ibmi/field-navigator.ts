/**
 * IBM i Field Navigation
 * 
 * Utilities for navigating to and manipulating input fields on IBM i screens.
 */

import { logger } from '../utils/logger.js';
import { sendKeys } from '../tools/send-keys.js';
import { readScreen } from '../automation/screen-reader.js';
import { waitForScreenChange } from '../utils/screen-poller.js';

/**
 * Navigate to specific field position using cursor positioning
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param row - Target row (1-based, 1-24)
 * @param col - Target column (1-based, 1-80)
 * @returns Promise<boolean> - true if navigation successful
 */
export async function navigateToField(
  windowHandle: number,
  row: number,
  col: number
): Promise<boolean> {
  try {
    logger.info(`Navigating to field at row ${row}, col ${col}`);
    
    // Validate position
    if (row < 1 || row > 24 || col < 1 || col > 80) {
      logger.error(`Invalid field position: row ${row}, col ${col}`);
      return false;
    }
    
    // Read current screen to get cursor position
    const screen = await readScreen(windowHandle, false, false);
    const currentRow = screen.cursor_position.row;
    const currentCol = screen.cursor_position.col;
    
    logger.debug(`Current cursor: row ${currentRow}, col ${currentCol}`);
    logger.debug(`Target cursor: row ${row}, col ${col}`);
    
    // Calculate movement needed
    const rowDiff = row - currentRow;
    const colDiff = col - currentCol;
    
    // If already at target position, we're done
    if (rowDiff === 0 && colDiff === 0) {
      logger.info('Already at target position');
      return true;
    }
    
    // Build key sequence for navigation
    let keys = '';
    
    // Move vertically first (using arrow keys)
    if (rowDiff > 0) {
      // Move down
      keys += '{DOWN}'.repeat(Math.abs(rowDiff));
    } else if (rowDiff < 0) {
      // Move up
      keys += '{UP}'.repeat(Math.abs(rowDiff));
    }
    
    // Move horizontally (using arrow keys)
    if (colDiff > 0) {
      // Move right
      keys += '{RIGHT}'.repeat(Math.abs(colDiff));
    } else if (colDiff < 0) {
      // Move left
      keys += '{LEFT}'.repeat(Math.abs(colDiff));
    }
    
    // Send navigation keys
    if (keys.length > 0) {
      logger.debug(`Sending navigation keys: ${keys}`);
      const result = await sendKeys(keys, windowHandle, 50);
      
      if (!result.success) {
        logger.error('Failed to send navigation keys:', result.error);
        return false;
      }
      
      // Wait a moment for cursor to move
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    // Verify cursor reached target (optional - could be expensive)
    // For now, assume success if keys were sent successfully
    logger.info('Navigation completed');
    return true;
    
  } catch (error: any) {
    logger.error('Error navigating to field:', error);
    return false;
  }
}

/**
 * Clear field content at current cursor position
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param length - Length of field to clear
 * @returns Promise<boolean> - true if field cleared successfully
 */
export async function clearField(
  windowHandle: number,
  length: number
): Promise<boolean> {
  try {
    logger.info(`Clearing field of length ${length}`);
    
    if (length <= 0) {
      logger.warn('Invalid field length');
      return false;
    }
    
    // Method 1: Use DELETE key to clear field
    // Send DELETE key multiple times to clear the field
    const deleteKeys = '{DELETE}'.repeat(length);
    
    let result = await sendKeys(deleteKeys, windowHandle, 20);
    if (!result.success) {
      logger.warn('DELETE method failed, trying BACKSPACE method');
      
      // Method 2: Use BACKSPACE as fallback
      const backspaceKeys = '{BACKSPACE}'.repeat(length);
      result = await sendKeys(backspaceKeys, windowHandle, 20);
      
      if (!result.success) {
        logger.error('Failed to clear field with both methods');
        return false;
      }
    }
    
    logger.info('Field cleared successfully');
    return true;
    
  } catch (error: any) {
    logger.error('Error clearing field:', error);
    return false;
  }
}

/**
 * Move to next field using TAB key
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns Promise<boolean> - true if moved to next field
 */
export async function moveToNextField(
  windowHandle: number
): Promise<boolean> {
  try {
    logger.debug('Moving to next field (TAB)');
    
    const result = await sendKeys('{TAB}', windowHandle, 100);
    
    if (!result.success) {
      logger.error('Failed to send TAB key:', result.error);
      return false;
    }
    
    // Wait for cursor to move
    await new Promise(resolve => setTimeout(resolve, 150));
    
    logger.debug('Moved to next field');
    return true;
    
  } catch (error: any) {
    logger.error('Error moving to next field:', error);
    return false;
  }
}

/**
 * Move to previous field using SHIFT+TAB
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns Promise<boolean> - true if moved to previous field
 */
export async function moveToPreviousField(
  windowHandle: number
): Promise<boolean> {
  try {
    logger.debug('Moving to previous field (SHIFT+TAB)');
    
    const result = await sendKeys('+{TAB}', windowHandle, 100);
    
    if (!result.success) {
      logger.error('Failed to send SHIFT+TAB:', result.error);
      return false;
    }
    
    // Wait for cursor to move
    await new Promise(resolve => setTimeout(resolve, 150));
    
    logger.debug('Moved to previous field');
    return true;
    
  } catch (error: any) {
    logger.error('Error moving to previous field:', error);
    return false;
  }
}

/**
 * Type value into field at current cursor position
 * Optionally clears field first
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param value - Value to type
 * @param clearFirst - Whether to clear field before typing (default: true)
 * @param fieldLength - Length of field (required if clearFirst is true)
 * @returns Promise<boolean> - true if value typed successfully
 */
export async function typeIntoField(
  windowHandle: number,
  value: string,
  clearFirst: boolean = true,
  fieldLength?: number
): Promise<boolean> {
  try {
    logger.info(`Typing value into field: "${value}"`);
    
    // Clear field if requested
    if (clearFirst) {
      if (!fieldLength) {
        logger.warn('Field length not provided, using value length');
        fieldLength = value.length;
      }
      
      const cleared = await clearField(windowHandle, fieldLength);
      if (!cleared) {
        logger.warn('Failed to clear field, attempting to type anyway');
      }
    }
    
    // Type the value
    const result = await sendKeys(value, windowHandle, 50);
    
    if (!result.success) {
      logger.error('Failed to type value:', result.error);
      return false;
    }
    
    logger.info('Value typed successfully');
    return true;
    
  } catch (error: any) {
    logger.error('Error typing into field:', error);
    return false;
  }
}

/**
 * Navigate to field and type value
 * Convenience function combining navigation and typing
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param row - Target row (1-based)
 * @param col - Target column (1-based)
 * @param value - Value to type
 * @param fieldLength - Length of field (for clearing)
 * @returns Promise<boolean> - true if successful
 */
export async function navigateAndType(
  windowHandle: number,
  row: number,
  col: number,
  value: string,
  fieldLength?: number
): Promise<boolean> {
  try {
    logger.info(`Navigate and type: row ${row}, col ${col}, value "${value}"`);
    
    // Navigate to field
    const navigated = await navigateToField(windowHandle, row, col);
    if (!navigated) {
      logger.error('Failed to navigate to field');
      return false;
    }
    
    // Type value
    const typed = await typeIntoField(windowHandle, value, true, fieldLength);
    if (!typed) {
      logger.error('Failed to type value');
      return false;
    }
    
    logger.info('Navigate and type completed successfully');
    return true;
    
  } catch (error: any) {
    logger.error('Error in navigate and type:', error);
    return false;
  }
}

// Made with Bob