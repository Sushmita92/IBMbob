/**
 * Screen Reading Verification Script
 * 
 * This script tests screen reading functionality independently
 * to verify OCR accuracy and performance.
 */

import { readScreen, captureScreen, extractText } from '../src/automation/screen-reader.js';
import { logger } from '../src/utils/logger.js';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

interface TestResult {
  testName: string;
  success: boolean;
  duration: number;
  details: string;
  error?: string;
}

const results: TestResult[] = [];

/**
 * Test 1: Capture screenshot independently
 */
async function testScreenCapture(): Promise<TestResult> {
  const testName = 'Screen Capture';
  logger.info(`\n${'='.repeat(80)}`);
  logger.info(`TEST: ${testName}`);
  logger.info('='.repeat(80));
  
  const startTime = Date.now();
  
  try {
    logger.info('Attempting to capture ACS window screenshot...');
    
    // Capture without window handle (auto-detect)
    const result = await captureScreen();
    
    const duration = Date.now() - startTime;
    
    if (!result.success || !result.path) {
      return {
        testName,
        success: false,
        duration,
        details: 'Screen capture failed',
        error: result.error,
      };
    }
    
    logger.info(`✅ Screenshot captured: ${result.path}`);
    logger.info(`   Window Handle: ${result.windowHandle}`);
    logger.info(`   Dimensions: ${result.width}x${result.height}`);
    logger.info(`   Duration: ${duration}ms`);
    
    return {
      testName,
      success: true,
      duration,
      details: `Screenshot saved to ${result.path}, ${result.width}x${result.height}px`,
    };
    
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logger.error(`❌ Screen capture failed:`, error);
    
    return {
      testName,
      success: false,
      duration,
      details: 'Exception during screen capture',
      error: error.message,
    };
  }
}

/**
 * Test 2: OCR text extraction
 */
async function testOCRExtraction(): Promise<TestResult> {
  const testName = 'OCR Text Extraction';
  logger.info(`\n${'='.repeat(80)}`);
  logger.info(`TEST: ${testName}`);
  logger.info('='.repeat(80));
  
  const startTime = Date.now();
  
  try {
    logger.info('Capturing screenshot for OCR test...');
    
    // First capture a screenshot
    const captureResult = await captureScreen();
    
    if (!captureResult.success || !captureResult.path) {
      return {
        testName,
        success: false,
        duration: Date.now() - startTime,
        details: 'Failed to capture screenshot for OCR',
        error: captureResult.error,
      };
    }
    
    logger.info(`Screenshot captured: ${captureResult.path}`);
    logger.info('Extracting text using OCR...');
    
    // Extract text
    const text = await extractText(captureResult.path);
    
    const duration = Date.now() - startTime;
    
    logger.info(`✅ OCR extraction completed`);
    logger.info(`   Text length: ${text.length} characters`);
    logger.info(`   Lines: ${text.split('\n').length}`);
    logger.info(`   Duration: ${duration}ms`);
    
    // Log first few lines of extracted text
    const lines = text.split('\n').slice(0, 5);
    logger.info('\n   First 5 lines of extracted text:');
    lines.forEach((line, i) => {
      logger.info(`   ${i + 1}: "${line}"`);
    });
    
    // Save extracted text to file for inspection
    const textPath = captureResult.path.replace('.png', '_extracted.txt');
    await writeFile(textPath, text, 'utf-8');
    logger.info(`\n   Full text saved to: ${textPath}`);
    
    return {
      testName,
      success: true,
      duration,
      details: `Extracted ${text.length} characters, ${text.split('\n').length} lines`,
    };
    
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logger.error(`❌ OCR extraction failed:`, error);
    
    return {
      testName,
      success: false,
      duration,
      details: 'Exception during OCR extraction',
      error: error.message,
    };
  }
}

/**
 * Test 3: Full screen reading workflow
 */
async function testFullScreenReading(): Promise<TestResult> {
  const testName = 'Full Screen Reading';
  logger.info(`\n${'='.repeat(80)}`);
  logger.info(`TEST: ${testName}`);
  logger.info('='.repeat(80));
  
  const startTime = Date.now();
  
  try {
    logger.info('Reading screen with full workflow...');
    
    // Read screen (auto-detect window)
    const screen = await readScreen(undefined, false, true);
    
    const duration = Date.now() - startTime;
    
    logger.info(`✅ Screen reading completed`);
    logger.info(`   Title: "${screen.title}"`);
    logger.info(`   Cursor: Row ${screen.cursor_position.row}, Col ${screen.cursor_position.col}`);
    logger.info(`   Message Line: "${screen.message_line}"`);
    logger.info(`   Content Length: ${screen.content.length} characters`);
    logger.info(`   Fields Detected: ${screen.fields?.length || 0}`);
    logger.info(`   Duration: ${duration}ms`);
    
    // Check if duration meets target (< 2 seconds)
    const meetsTarget = duration < 2000;
    logger.info(`   Performance: ${meetsTarget ? '✅' : '⚠️'} ${duration}ms ${meetsTarget ? '(within target)' : '(exceeds 2s target)'}`);
    
    // Log screen content preview
    logger.info('\n   Screen Content Preview (first 10 lines):');
    const lines = screen.content.split('\n').slice(0, 10);
    lines.forEach((line, i) => {
      logger.info(`   ${String(i + 1).padStart(2, ' ')}: ${line}`);
    });
    
    // Save full screen content to file
    const contentPath = join(process.cwd(), 'tests', `screen_content_${Date.now()}.txt`);
    await writeFile(contentPath, screen.content, 'utf-8');
    logger.info(`\n   Full screen content saved to: ${contentPath}`);
    
    return {
      testName,
      success: true,
      duration,
      details: `Title: "${screen.title}", ${screen.fields?.length || 0} fields, ${duration}ms`,
    };
    
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logger.error(`❌ Full screen reading failed:`, error);
    
    return {
      testName,
      success: false,
      duration,
      details: 'Exception during full screen reading',
      error: error.message,
    };
  }
}

/**
 * Generate test report
 */
function generateReport() {
  logger.info(`\n${'='.repeat(80)}`);
  logger.info('SCREEN READING VERIFICATION REPORT');
  logger.info('='.repeat(80));
  
  const totalTests = results.length;
  const passedTests = results.filter(r => r.success).length;
  const failedTests = totalTests - passedTests;
  
  logger.info(`\nTotal Tests: ${totalTests}`);
  logger.info(`Passed: ${passedTests} ✅`);
  logger.info(`Failed: ${failedTests} ❌`);
  logger.info(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  
  logger.info('\nTest Results:');
  logger.info('-'.repeat(80));
  
  results.forEach((result, i) => {
    const status = result.success ? '✅ PASS' : '❌ FAIL';
    logger.info(`\n${i + 1}. ${result.testName}: ${status}`);
    logger.info(`   Duration: ${result.duration}ms`);
    logger.info(`   Details: ${result.details}`);
    if (result.error) {
      logger.info(`   Error: ${result.error}`);
    }
  });
  
  // Performance analysis
  logger.info('\n' + '='.repeat(80));
  logger.info('PERFORMANCE ANALYSIS');
  logger.info('='.repeat(80));
  
  const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length;
  logger.info(`\nAverage Duration: ${avgDuration.toFixed(0)}ms`);
  
  const fullReadResult = results.find(r => r.testName === 'Full Screen Reading');
  if (fullReadResult) {
    const meetsTarget = fullReadResult.duration < 2000;
    logger.info(`Full Screen Read: ${fullReadResult.duration}ms ${meetsTarget ? '✅ (< 2s target)' : '⚠️ (exceeds 2s target)'}`);
  }
  
  // Recommendations
  logger.info('\n' + '='.repeat(80));
  logger.info('RECOMMENDATIONS');
  logger.info('='.repeat(80));
  
  if (failedTests > 0) {
    logger.info('\n⚠️ Some tests failed. Review errors above and:');
    logger.info('   1. Ensure ACS session is running');
    logger.info('   2. Check Tesseract.js installation');
    logger.info('   3. Verify PowerShell scripts are accessible');
  } else {
    logger.info('\n✅ All tests passed! Screen reading is functional.');
  }
  
  if (fullReadResult && fullReadResult.duration >= 2000) {
    logger.info('\n⚠️ Performance exceeds 2-second target. Consider:');
    logger.info('   1. Optimizing image preprocessing');
    logger.info('   2. Reducing OCR resolution if acceptable');
    logger.info('   3. Caching Tesseract worker');
  }
  
  logger.info('\n' + '='.repeat(80));
}

/**
 * Main test execution
 */
async function main() {
  logger.info('IBM i MCP Server - Screen Reading Verification');
  logger.info('='.repeat(80));
  logger.info('\nThis script will test screen reading functionality independently.');
  logger.info('Ensure an ACS session is running before proceeding.\n');
  
  try {
    // Run tests
    results.push(await testScreenCapture());
    results.push(await testOCRExtraction());
    results.push(await testFullScreenReading());
    
    // Generate report
    generateReport();
    
    // Exit with appropriate code
    const allPassed = results.every(r => r.success);
    process.exit(allPassed ? 0 : 1);
    
  } catch (error) {
    logger.error('Fatal error during verification:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { testScreenCapture, testOCRExtraction, testFullScreenReading };

// Made with Bob