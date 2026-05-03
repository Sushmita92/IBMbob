/**
 * Fill Screen Fields Tool
 * 
 * This tool fills multiple input fields on an IBM i screen in a single operation.
 */

import { logger } from '../utils/logger.js';
import { navigateToField, typeIntoField } from '../ibmi/field-navigator.js';
import { sendKeys } from './send-keys.js';
import { readScreen } from '../automation/screen-reader.js';
import { waitForScreenChange } from '../utils/screen-poller.js';

/**
 * Field to fill
 */
export interface FieldToFill {
  row: number;
  col: number;
  value: string;
}

/**
 * Result of fill fields operation
 */
export interface FillFieldsResult {
  success: boolean;
  fields_filled: number;
  message: string;
  errors?: string[];
}

/**
 * Fill multiple fields on the screen
 * 
 * @param windowHandle - Window handle of the ACS session
 * @param fields - Array of fields to fill
 * @param submit - Whether to press ENTER after filling (default: false)
 * @returns Promise<FillFieldsResult> - Result of operation
 */
export async function fillScreenFields(
  windowHandle: number,
  fields: FieldToFill[],
  submit: boolean = false
): Promise<FillFieldsResult> {
  try {
    logger.info(`Filling ${fields.length} fields on screen...`);
    
    if (!fields || fields.length === 0) {
      return {
        success: false,
        fields_filled: 0,
        message: 'No fields provided to fill',
      };
    }
    
    // Validate all field positions first
    const errors: string[] = [];
    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      
      if (!field.row || !field.col || field.value === undefined) {
        errors.push(`Field ${i + 1}: Missing required properties (row, col, value)`);
        continue;
      }
      
      if (field.row < 1 || field.row > 24) {
        errors.push(`Field ${i + 1}: Invalid row ${field.row} (must be 1-24)`);
      }
      
      if (field.col < 1 || field.col > 80) {
        errors.push(`Field ${i + 1}: Invalid column ${field.col} (must be 1-80)`);
      }
    }
    
    if (errors.length > 0) {
      logger.error('Field validation failed:', errors);
      return {
        success: false,
        fields_filled: 0,
        message: 'Field validation failed',
        errors,
      };
    }
    
    // Read initial screen state
    const initialScreen = await readScreen(windowHandle, false, false);
    logger.debug('Initial screen captured');
    
    // Fill each field
    let fieldsFilled = 0;
    const fieldErrors: string[] = [];
    
    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      logger.info(`Filling field ${i + 1}/${fields.length}: row ${field.row}, col ${field.col}, value "${field.value}"`);
      
      try {
        // Navigate to field position
        const navigated = await navigateToField(windowHandle, field.row, field.col);
        if (!navigated) {
          const error = `Failed to navigate to field at row ${field.row}, col ${field.col}`;
          logger.error(error);
          fieldErrors.push(error);
          continue;
        }
        
        // Type value into field
        // Estimate field length based on value length (add some buffer)
        const estimatedLength = Math.max(field.value.length, 10);
        const typed = await typeIntoField(
          windowHandle,
          field.value,
          true,
          estimatedLength
        );
        
        if (!typed) {
          const error = `Failed to type value into field at row ${field.row}, col ${field.col}`;
          logger.error(error);
          fieldErrors.push(error);
          continue;
        }
        
        fieldsFilled++;
        logger.info(`Field ${i + 1} filled successfully`);
        
        // Small delay between fields
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error: any) {
        const errorMsg = `Error filling field ${i + 1}: ${error.message}`;
        logger.error(errorMsg);
        fieldErrors.push(errorMsg);
      }
    }
    
    // Submit if requested
    if (submit && fieldsFilled > 0) {
      logger.info('Submitting form (pressing ENTER)...');
      
      try {
        const submitResult = await sendKeys('{ENTER}', windowHandle, 200);
        
        if (!submitResult.success) {
          logger.error('Failed to submit form:', submitResult.error);
          fieldErrors.push('Failed to submit form');
        } else {
          // Wait for screen to change
          logger.debug('Waiting for screen to change after submit...');
          await waitForScreenChange(windowHandle, 5000, 500);
          logger.info('Form submitted successfully');
        }
      } catch (error: any) {
        const errorMsg = `Error submitting form: ${error.message}`;
        logger.error(errorMsg);
        fieldErrors.push(errorMsg);
      }
    }
    
    // Prepare result
    const success = fieldsFilled > 0 && fieldErrors.length === 0;
    let message = `Successfully filled ${fieldsFilled} of ${fields.length} fields`;
    
    if (submit && success) {
      message += ' and submitted form';
    } else if (submit && fieldsFilled > 0) {
      message += ' but encountered errors during submission';
    }
    
    if (fieldErrors.length > 0) {
      message += ` (${fieldErrors.length} errors)`;
    }
    
    logger.info(`Fill fields operation completed: ${message}`);
    
    return {
      success,
      fields_filled: fieldsFilled,
      message,
      errors: fieldErrors.length > 0 ? fieldErrors : undefined,
    };
    
  } catch (error: any) {
    logger.error('Error in fill screen fields:', error);
    return {
      success: false,
      fields_filled: 0,
      message: `Error: ${error.message}`,
    };
  }
}

/**
 * MCP Tool Definition for fill_screen_fields
 */
export const fillScreenFieldsTool = {
  name: 'fill_screen_fields',
  description: 'Fill multiple input fields on an IBM i screen. Navigates to each field position, clears existing content, and types the new value. Optionally submits the form after filling all fields.',
  inputSchema: {
    type: 'object',
    properties: {
      fields: {
        type: 'array',
        description: 'Array of fields to fill. Each field must have row (1-24), col (1-80), and value properties.',
        items: {
          type: 'object',
          properties: {
            row: {
              type: 'number',
              description: 'Row position of the field (1-24)',
            },
            col: {
              type: 'number',
              description: 'Column position of the field (1-80)',
            },
            value: {
              type: 'string',
              description: 'Value to type into the field',
            },
          },
          required: ['row', 'col', 'value'],
        },
      },
      window_handle: {
        type: 'number',
        description: 'Optional window handle to target. If not provided, uses the active ACS window.',
      },
      submit: {
        type: 'boolean',
        description: 'Whether to press ENTER after filling all fields (default: false)',
      },
    },
    required: ['fields'],
  },
};

/**
 * MCP Tool Handler for fill_screen_fields
 */
export async function handleFillScreenFields(args: any): Promise<any> {
  try {
    const result = await fillScreenFields(
      args.window_handle,
      args.fields,
      args.submit ?? false
    );
    
    // Format response
    let textOutput = `Fill Screen Fields Result\n`;
    textOutput += `${'='.repeat(80)}\n\n`;
    textOutput += `Status: ${result.success ? '✅ SUCCESS' : '❌ FAILED'}\n`;
    textOutput += `Fields Filled: ${result.fields_filled}\n`;
    textOutput += `Message: ${result.message}\n`;
    
    if (result.errors && result.errors.length > 0) {
      textOutput += `\nErrors:\n`;
      result.errors.forEach((error, index) => {
        textOutput += `  ${index + 1}. ${error}\n`;
      });
    }
    
    return {
      content: [
        {
          type: 'text',
          text: textOutput,
        },
        {
          type: 'text',
          text: `\n\nStructured Data:\n${JSON.stringify(result, null, 2)}`,
        },
      ],
    };
  } catch (error: any) {
    logger.error('Error in handleFillScreenFields:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error filling screen fields: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
}

// Made with Bob