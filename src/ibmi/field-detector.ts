/**
 * IBM i Field Detection
 * 
 * Utilities for detecting and identifying input fields on IBM i screens.
 */

import { logger } from '../utils/logger.js';
import { readScreen } from '../automation/screen-reader.js';
import type { ScreenField } from '../types.js';

/**
 * Field type enumeration
 */
export type FieldType = 'text' | 'numeric' | 'date' | 'time' | 'option' | 'unknown';

/**
 * Detected field with additional metadata
 */
export interface DetectedField extends ScreenField {
  type: FieldType;
  label?: string;
  isRequired?: boolean;
}

/**
 * Detect input fields on current screen
 * 
 * @param windowHandle - Window handle of the ACS session
 * @returns Promise<DetectedField[]> - Array of detected fields with metadata
 */
export async function detectInputFields(
  windowHandle: number
): Promise<DetectedField[]> {
  try {
    logger.info('Detecting input fields on screen...');
    
    // Read screen content
    const screen = await readScreen(windowHandle, false, false);
    const lines = screen.content.split('\n');
    
    const fields: DetectedField[] = [];
    
    // Pattern 1: Underscores (______)
    const underscorePattern = /_{3,}/g;
    
    // Pattern 2: Dots (.......)
    const dotPattern = /\.{3,}/g;
    
    // Pattern 3: Brackets with spaces [      ]
    const bracketPattern = /\[\s{3,}\]/g;
    
    // Pattern 4: Colons followed by spaces (Name: _____)
    const colonPattern = /([A-Za-z][A-Za-z0-9\s]*?):\s+(_{3,}|\.{3,})/g;
    
    for (let row = 0; row < lines.length; row++) {
      const line = lines[row];
      
      // Detect underscore fields
      let match;
      underscorePattern.lastIndex = 0;
      while ((match = underscorePattern.exec(line)) !== null) {
        const field = createDetectedField(
          row + 1,
          match.index + 1,
          match[0].length,
          lines,
          row,
          match.index
        );
        fields.push(field);
      }
      
      // Detect dot fields
      dotPattern.lastIndex = 0;
      while ((match = dotPattern.exec(line)) !== null) {
        const field = createDetectedField(
          row + 1,
          match.index + 1,
          match[0].length,
          lines,
          row,
          match.index
        );
        fields.push(field);
      }
      
      // Detect bracket fields
      bracketPattern.lastIndex = 0;
      while ((match = bracketPattern.exec(line)) !== null) {
        const field = createDetectedField(
          row + 1,
          match.index + 2, // +2 to skip opening bracket
          match[0].length - 2, // -2 for brackets
          lines,
          row,
          match.index
        );
        fields.push(field);
      }
      
      // Detect labeled fields (e.g., "User: _____")
      colonPattern.lastIndex = 0;
      while ((match = colonPattern.exec(line)) !== null) {
        const label = match[1].trim();
        const fieldPattern = match[2];
        const fieldStart = match.index + match[1].length + 1; // After colon
        
        // Find where the actual field starts (skip spaces after colon)
        let fieldCol = fieldStart;
        while (fieldCol < line.length && line[fieldCol] === ' ') {
          fieldCol++;
        }
        
        const field = createDetectedField(
          row + 1,
          fieldCol + 1,
          fieldPattern.length,
          lines,
          row,
          fieldCol,
          label
        );
        fields.push(field);
      }
    }
    
    // Remove duplicate fields (same position)
    const uniqueFields = removeDuplicateFields(fields);
    
    logger.info(`Detected ${uniqueFields.length} input fields`);
    return uniqueFields;
    
  } catch (error: any) {
    logger.error('Error detecting input fields:', error);
    return [];
  }
}

/**
 * Create a detected field with metadata
 */
function createDetectedField(
  row: number,
  col: number,
  length: number,
  lines: string[],
  lineIndex: number,
  colIndex: number,
  explicitLabel?: string
): DetectedField {
  // Extract label if not provided
  const label = explicitLabel || extractFieldLabel(lines, lineIndex, colIndex);
  
  // Identify field type
  const type = identifyFieldType('', label);
  
  // Check if field is required (look for asterisk or "required" nearby)
  const isRequired = checkIfRequired(lines, lineIndex, colIndex);
  
  return {
    row,
    col,
    length,
    value: '',
    type,
    label,
    isRequired,
  };
}

/**
 * Extract field label by looking to the left of the field
 */
function extractFieldLabel(
  lines: string[],
  lineIndex: number,
  colIndex: number
): string | undefined {
  if (lineIndex < 0 || lineIndex >= lines.length) {
    return undefined;
  }
  
  const line = lines[lineIndex];
  
  // Look for text to the left of the field
  const beforeField = line.substring(0, colIndex).trim();
  
  // Extract last word or phrase (up to 30 chars)
  const labelMatch = beforeField.match(/([A-Za-z][A-Za-z0-9\s]{0,29})$/);
  if (labelMatch) {
    return labelMatch[1].trim();
  }
  
  return undefined;
}

/**
 * Check if field is required
 */
function checkIfRequired(
  lines: string[],
  lineIndex: number,
  colIndex: number
): boolean {
  if (lineIndex < 0 || lineIndex >= lines.length) {
    return false;
  }
  
  const line = lines[lineIndex];
  
  // Check for asterisk near field
  const beforeField = line.substring(Math.max(0, colIndex - 5), colIndex);
  const afterField = line.substring(colIndex, Math.min(line.length, colIndex + 50));
  
  if (beforeField.includes('*') || afterField.includes('*')) {
    return true;
  }
  
  // Check for "required" text nearby
  const context = beforeField + afterField;
  if (/required/i.test(context)) {
    return true;
  }
  
  return false;
}

/**
 * Remove duplicate fields at the same position
 */
function removeDuplicateFields(fields: DetectedField[]): DetectedField[] {
  const seen = new Set<string>();
  const unique: DetectedField[] = [];
  
  for (const field of fields) {
    const key = `${field.row},${field.col}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(field);
    }
  }
  
  return unique;
}

/**
 * Identify field type based on content and label
 * 
 * @param fieldContent - Current content of the field
 * @param fieldLabel - Label associated with the field
 * @returns FieldType - Identified field type
 */
export function identifyFieldType(
  fieldContent: string,
  fieldLabel?: string
): FieldType {
  const content = fieldContent.toLowerCase();
  const label = (fieldLabel || '').toLowerCase();
  
  // Check label for type hints
  if (label) {
    // Date fields
    if (label.includes('date') || label.includes('dt')) {
      return 'date';
    }
    
    // Time fields
    if (label.includes('time') || label.includes('tm')) {
      return 'time';
    }
    
    // Numeric fields
    if (
      label.includes('number') ||
      label.includes('amount') ||
      label.includes('qty') ||
      label.includes('quantity') ||
      label.includes('count') ||
      label.includes('id') ||
      label.includes('code')
    ) {
      return 'numeric';
    }
    
    // Option fields
    if (
      label.includes('option') ||
      label.includes('selection') ||
      label.includes('choice') ||
      label.includes('select')
    ) {
      return 'option';
    }
    
    // Password fields
    if (label.includes('password') || label.includes('pwd')) {
      return 'text'; // Still text, but sensitive
    }
    
    // User/name fields
    if (label.includes('user') || label.includes('name')) {
      return 'text';
    }
  }
  
  // Check content for type hints
  if (content) {
    // Date patterns (MM/DD/YY, YYYY-MM-DD, etc.)
    if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(content)) {
      return 'date';
    }
    
    // Time patterns (HH:MM, HH:MM:SS)
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(content)) {
      return 'time';
    }
    
    // Numeric patterns (only digits, possibly with decimal)
    if (/^\d+(\.\d+)?$/.test(content)) {
      return 'numeric';
    }
    
    // Single character (likely an option)
    if (content.length === 1 && /[a-z0-9]/.test(content)) {
      return 'option';
    }
  }
  
  // Default to text if no specific type identified
  return content || label ? 'text' : 'unknown';
}

/**
 * Get field at specific position
 * 
 * @param fields - Array of detected fields
 * @param row - Row position (1-based)
 * @param col - Column position (1-based)
 * @returns DetectedField | undefined - Field at position or undefined
 */
export function getFieldAtPosition(
  fields: DetectedField[],
  row: number,
  col: number
): DetectedField | undefined {
  return fields.find(
    (field) =>
      field.row === row &&
      col >= field.col &&
      col < field.col + field.length
  );
}

/**
 * Find fields by label
 * 
 * @param fields - Array of detected fields
 * @param labelPattern - String or RegExp to match against labels
 * @returns DetectedField[] - Matching fields
 */
export function findFieldsByLabel(
  fields: DetectedField[],
  labelPattern: string | RegExp
): DetectedField[] {
  const pattern =
    typeof labelPattern === 'string'
      ? new RegExp(labelPattern, 'i')
      : labelPattern;
  
  return fields.filter(
    (field) => field.label && pattern.test(field.label)
  );
}

/**
 * Find fields by type
 * 
 * @param fields - Array of detected fields
 * @param type - Field type to filter by
 * @returns DetectedField[] - Matching fields
 */
export function findFieldsByType(
  fields: DetectedField[],
  type: FieldType
): DetectedField[] {
  return fields.filter((field) => field.type === type);
}

// Made with Bob