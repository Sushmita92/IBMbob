/**
 * Screen reading and parsing for IBM i 5250 screens
 */

import { createWorker } from 'tesseract.js';
import sharp from 'sharp';
import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { executePowerShellScript } from '../utils/powershell.js';
import { logger } from '../utils/logger.js';
import type {
  CaptureScreenResult,
  ScreenContent,
  ScreenField,
  CursorPosition,
} from '../types.js';

// Constants for IBM i 5250 screen format
const SCREEN_ROWS = 24;
const SCREEN_COLS = 80;
const MESSAGE_LINE = 24;

/**
 * Capture screenshot of ACS window
 */
export async function captureScreen(
  windowHandle?: number
): Promise<CaptureScreenResult> {
  logger.info('Capturing ACS screen...');

  const scriptPath = join(process.cwd(), 'scripts', 'capture-screen.ps1');
  const args: Record<string, string | boolean> = {};

  if (windowHandle) {
    args.WindowHandle = String(windowHandle);
  }

  const result = await executePowerShellScript(scriptPath, args);

  if (result.exitCode !== 0) {
    logger.error('Screen capture failed:', result.stderr);
    return {
      success: false,
      error: result.stderr || 'Screen capture failed',
    };
  }

  try {
    // Extract JSON from stdout (skip any non-JSON lines from PowerShell Write-Host/progress)
    const stdout = result.stdout.trim();
    const jsonStart = stdout.indexOf('{');
    const jsonEnd = stdout.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error('No JSON object found in output');
    }
    const jsonStr = stdout.substring(jsonStart, jsonEnd + 1);
    const captureResult: CaptureScreenResult = JSON.parse(jsonStr);
    logger.info('Screen captured successfully:', captureResult.path);
    return captureResult;
  } catch (error) {
    logger.error('Failed to parse capture result:', error);
    return {
      success: false,
      error: 'Failed to parse screen capture result',
    };
  }
}

/**
 * Extract text from screenshot using OCR
 */
export async function extractText(imagePath: string): Promise<string> {
  logger.info('Extracting text from screenshot...');

  try {
    // Get image dimensions first
    const metadata = await sharp(imagePath).metadata();
    const imgWidth = metadata.width || 800;
    const imgHeight = metadata.height || 600;
    
    // Crop to terminal area only (exclude title bar, menu, toolbar, find bar, and status bar)
    // ACS window: title ~30px, menu ~25px, toolbar ~30px, find bar ~25px = ~110px top
    // Status bar at bottom: ~25px
    const topCrop = Math.min(110, Math.floor(imgHeight * 0.15));
    const bottomCrop = Math.min(30, Math.floor(imgHeight * 0.04));
    const terminalHeight = imgHeight - topCrop - bottomCrop;
    
    // Preprocess image for better OCR results - crop and enhance
    const processedImagePath = imagePath.replace('.png', '_processed.png');
    
    await sharp(imagePath)
      .extract({ left: 0, top: topCrop, width: imgWidth, height: terminalHeight })
      .greyscale()
      .normalize()
      .threshold(128)
      .toFile(processedImagePath);

    // Initialize Tesseract worker
    const worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          logger.debug(`OCR progress: ${Math.round(m.progress * 100)}%`);
        }
      },
    });

    // Configure for monospace terminal text
    await worker.setParameters({
      tessedit_char_whitelist:
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:!?@#$%^&*()_+-=[]{}|\\/<>\'"`~',
      preserve_interword_spaces: '1',
    });

    // Perform OCR
    const {
      data: { text },
    } = await worker.recognize(processedImagePath);

    await worker.terminate();

    // Clean up processed image
    try {
      await unlink(processedImagePath);
    } catch (error) {
      logger.warn('Failed to delete processed image:', error);
    }

    logger.info('Text extraction completed');
    return text;
  } catch (error) {
    logger.error('OCR extraction failed:', error);
    throw new Error(`Failed to extract text: ${error}`);
  }
}

/**
 * Parse screen content into structured format
 */
export function parseScreenContent(
  text: string,
  includeFields: boolean = false
): Omit<ScreenContent, 'screenshot'> {
  logger.info('Parsing screen content...');

  const lines = text.split('\n').map((line) => line.trimEnd());

  // Ensure we have exactly 24 lines (pad or truncate)
  while (lines.length < SCREEN_ROWS) {
    lines.push('');
  }
  if (lines.length > SCREEN_ROWS) {
    lines.splice(SCREEN_ROWS);
  }

  // Normalize each line to 80 characters
  const normalizedLines = lines.map((line) => {
    if (line.length > SCREEN_COLS) {
      return line.substring(0, SCREEN_COLS);
    }
    return line.padEnd(SCREEN_COLS, ' ');
  });

  // Extract title (typically first 1-2 lines)
  const title = extractTitle(normalizedLines);

  // Extract message line (line 24)
  const messageLine = normalizedLines[MESSAGE_LINE - 1].trim();

  // Detect cursor position (basic heuristic)
  const cursorPosition = detectCursorPosition(normalizedLines);

  // Full content
  const content = normalizedLines.join('\n');

  const result: Omit<ScreenContent, 'screenshot'> = {
    title,
    content,
    cursor_position: cursorPosition,
    message_line: messageLine,
  };

  // Parse fields if requested
  if (includeFields) {
    result.fields = parseFields(normalizedLines);
  }

  logger.info('Screen content parsed successfully');
  return result;
}

/**
 * Extract screen title from first few lines
 */
function extractTitle(lines: string[]): string {
  // Look for non-empty content in first 3 lines
  const titleLines: string[] = [];

  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const line = lines[i].trim();
    if (line.length > 0) {
      titleLines.push(line);
    }
  }

  // If we found title lines, join them
  if (titleLines.length > 0) {
    return titleLines.join(' ').trim();
  }

  return 'IBM i Screen';
}

/**
 * Detect cursor position (basic implementation)
 * In a real 5250 screen, cursor position would be indicated by the terminal
 * For OCR, we'll use heuristics to guess likely cursor position
 */
export function detectCursorPosition(lines: string[]): CursorPosition {
  // Look for common input indicators or empty fields
  // This is a simplified heuristic - real implementation would need
  // more sophisticated detection

  // Check for common input prompts
  const inputPatterns = [
    /User\s*\.*\s*$/i,
    /Password\s*\.*\s*$/i,
    /Command\s*==>\s*$/i,
    /Selection\s*\.*\s*$/i,
    /Option\s*\.*\s*$/i,
  ];

  for (let row = 0; row < lines.length; row++) {
    const line = lines[row];

    for (const pattern of inputPatterns) {
      const match = line.match(pattern);
      if (match) {
        return {
          row: row + 1, // 1-based
          col: match.index! + match[0].length + 1, // 1-based
        };
      }
    }
  }

  // Default to a common position (row 6, col 17 is typical for sign-on)
  return { row: 6, col: 17 };
}

/**
 * Parse field positions from screen content
 * This is a basic implementation that identifies potential input fields
 */
export function parseFields(lines: string[]): ScreenField[] {
  const fields: ScreenField[] = [];

  // Look for patterns that indicate input fields:
  // - Sequences of dots (.......)
  // - Underscores (_______)
  // - Empty spaces after labels

  const fieldPatterns = [
    /\.{3,}/g, // Dots
    /_{3,}/g, // Underscores
  ];

  for (let row = 0; row < lines.length; row++) {
    const line = lines[row];

    for (const pattern of fieldPatterns) {
      let match;
      while ((match = pattern.exec(line)) !== null) {
        fields.push({
          row: row + 1, // 1-based
          col: match.index + 1, // 1-based
          length: match[0].length,
          value: '', // Empty for now, would need to detect filled values
        });
      }
    }
  }

  logger.debug(`Detected ${fields.length} potential fields`);
  return fields;
}

/**
 * Read screen content with optional screenshot
 */
export async function readScreen(
  windowHandle?: number,
  includeScreenshot: boolean = false,
  parseFieldsFlag: boolean = false
): Promise<ScreenContent> {
  const startTime = Date.now();

  // Capture screenshot
  const captureResult = await captureScreen(windowHandle);

  if (!captureResult.success || !captureResult.path) {
    throw new Error(captureResult.error || 'Screen capture failed');
  }

  try {
    // Extract text using OCR
    const text = await extractText(captureResult.path);

    // Parse content
    const parsedContent = parseScreenContent(text, parseFieldsFlag);

    // Include screenshot if requested
    let screenshot: string | undefined;
    if (includeScreenshot) {
      const imageBuffer = await readFile(captureResult.path);
      screenshot = imageBuffer.toString('base64');
    }

    // Clean up screenshot file
    try {
      await unlink(captureResult.path);
    } catch (error) {
      logger.warn('Failed to delete screenshot:', error);
    }

    const duration = Date.now() - startTime;
    logger.info(`Screen reading completed in ${duration}ms`);

    return {
      ...parsedContent,
      screenshot,
    };
  } catch (error) {
    // Clean up screenshot file on error
    try {
      await unlink(captureResult.path);
    } catch (cleanupError) {
      logger.warn('Failed to delete screenshot after error:', cleanupError);
    }
    throw error;
  }
}

// Made with Bob