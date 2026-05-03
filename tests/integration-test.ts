/**
 * Integration Test for IBM i MCP Server
 * Phase 1 + Phase 2 Functionality
 * 
 * This test validates:
 * - launch_ibmi_session tool
 * - send_keys tool
 * - read_screen tool
 */

import { launchIBMiSession } from '../src/tools/launch-session.js';
import { sendKeys } from '../src/tools/send-keys.js';
import { readScreenContent } from '../src/tools/read-screen.js';
import type { LaunchSessionResult, ScreenContent } from '../src/types.js';

// Test configuration
const TEST_CONFIG = {
  sessionName: 'system_Name',
  username: 'user_id_pwd',
  password: 'user_id_pwd',
  autoLogin: true,
  delays: {
    afterLaunch: 5000,      // Wait 5s after launch for login to complete
    afterKeystroke: 2000,   // Wait 2s after sending keys
    betweenTests: 1000,     // Wait 1s between test steps
  },
  performance: {
    maxLaunchTime: 10000,   // 10 seconds
    maxReadTime: 2000,      // 2 seconds
    maxSendKeysTime: 1000,  // 1 second
  },
};

// Test results tracking
interface TestResult {
  name: string;
  success: boolean;
  duration: number;
  error?: string;
  details?: any;
}

const testResults: TestResult[] = [];

/**
 * Utility: Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Utility: Log test step
 */
function logStep(step: string, details?: any) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`TEST STEP: ${step}`);
  console.log(`${'='.repeat(80)}`);
  if (details) {
    console.log(JSON.stringify(details, null, 2));
  }
}

/**
 * Utility: Log test result
 */
function logResult(result: TestResult) {
  const status = result.success ? '✅ PASS' : '❌ FAIL';
  console.log(`\n${status} - ${result.name} (${result.duration}ms)`);
  if (result.error) {
    console.error(`Error: ${result.error}`);
  }
  if (result.details) {
    console.log('Details:', JSON.stringify(result.details, null, 2));
  }
}

/**
 * Test 1: Launch ACS Session with Auto-Login
 */
async function testLaunchSession(): Promise<LaunchSessionResult | null> {
  logStep('Test 1: Launch IBM i Session', {
    session: TEST_CONFIG.sessionName,
    username: TEST_CONFIG.username,
    autoLogin: TEST_CONFIG.autoLogin,
  });

  const startTime = Date.now();
  
  try {
    const result = await launchIBMiSession(
      TEST_CONFIG.sessionName,
      TEST_CONFIG.username,
      TEST_CONFIG.password,
      TEST_CONFIG.autoLogin
    );

    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      name: 'Launch Session',
      success: result.success,
      duration,
      details: result,
    };

    if (!result.success) {
      testResult.error = result.error || 'Unknown error';
    }

    // Check performance
    if (duration > TEST_CONFIG.performance.maxLaunchTime) {
      console.warn(`⚠️  Launch took ${duration}ms (target: ${TEST_CONFIG.performance.maxLaunchTime}ms)`);
    }

    // Verify window handle is returned
    if (result.success && !result.windowHandle) {
      testResult.success = false;
      testResult.error = 'No window handle returned';
    }

    testResults.push(testResult);
    logResult(testResult);

    if (result.success) {
      console.log(`\n✅ Session launched successfully`);
      console.log(`   Process ID: ${result.processId}`);
      console.log(`   Window Handle: ${result.windowHandle}`);
      console.log(`   Duration: ${duration}ms`);
      
      // Wait for login to complete
      console.log(`\nWaiting ${TEST_CONFIG.delays.afterLaunch}ms for login to complete...`);
      await sleep(TEST_CONFIG.delays.afterLaunch);
      
      return result;
    }

    return null;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({
      name: 'Launch Session',
      success: false,
      duration,
      error: error.message,
    });
    logResult(testResults[testResults.length - 1]);
    return null;
  }
}

/**
 * Test 2: Read Sign-On Screen
 */
async function testReadSignOnScreen(windowHandle?: number): Promise<ScreenContent | null> {
  logStep('Test 2: Read Sign-On Screen', {
    windowHandle,
    includeScreenshot: false,
    parseFields: false,
  });

  const startTime = Date.now();

  try {
    const result = await readScreenContent(windowHandle, false, false);
    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      name: 'Read Sign-On Screen',
      success: true,
      duration,
      details: {
        title: result.title,
        contentLength: result.content.length,
        cursorPosition: result.cursor_position,
        messageLine: result.message_line,
      },
    };

    // Verify screen content
    if (!result.content || result.content.length === 0) {
      testResult.success = false;
      testResult.error = 'No screen content captured';
    }

    // Check performance
    if (duration > TEST_CONFIG.performance.maxReadTime) {
      console.warn(`⚠️  Screen read took ${duration}ms (target: ${TEST_CONFIG.performance.maxReadTime}ms)`);
    }

    // Verify message line is extracted
    if (!result.message_line) {
      console.warn('⚠️  Message line not extracted');
    }

    testResults.push(testResult);
    logResult(testResult);

    if (testResult.success) {
      console.log(`\n✅ Screen read successfully`);
      console.log(`   Title: ${result.title}`);
      console.log(`   Content Length: ${result.content.length} chars`);
      console.log(`   Cursor: Row ${result.cursor_position.row}, Col ${result.cursor_position.col}`);
      console.log(`   Message Line: ${result.message_line}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`\nScreen Content Preview (first 500 chars):`);
      console.log(result.content.substring(0, 500));
      
      return result;
    }

    return null;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({
      name: 'Read Sign-On Screen',
      success: false,
      duration,
      error: error.message,
    });
    logResult(testResults[testResults.length - 1]);
    return null;
  }
}

/**
 * Test 3: Send Test Command
 */
async function testSendCommand(windowHandle?: number): Promise<boolean> {
  logStep('Test 3: Send Test Command', {
    command: 'WRKSYSSTS',
    windowHandle,
  });

  const startTime = Date.now();

  try {
    // Send WRKSYSSTS command
    const result = await sendKeys('WRKSYSSTS{ENTER}', windowHandle, 100);
    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      name: 'Send Command',
      success: result.success,
      duration,
      details: result,
    };

    if (!result.success) {
      testResult.error = result.error || 'Unknown error';
    }

    // Check performance
    if (duration > TEST_CONFIG.performance.maxSendKeysTime) {
      console.warn(`⚠️  Send keys took ${duration}ms (target: ${TEST_CONFIG.performance.maxSendKeysTime}ms)`);
    }

    testResults.push(testResult);
    logResult(testResult);

    if (result.success) {
      console.log(`\n✅ Command sent successfully`);
      console.log(`   Keys: WRKSYSSTS{ENTER}`);
      console.log(`   Duration: ${duration}ms`);
      
      // Wait for screen to update
      console.log(`\nWaiting ${TEST_CONFIG.delays.afterKeystroke}ms for screen to update...`);
      await sleep(TEST_CONFIG.delays.afterKeystroke);
      
      return true;
    }

    return false;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({
      name: 'Send Command',
      success: false,
      duration,
      error: error.message,
    });
    logResult(testResults[testResults.length - 1]);
    return false;
  }
}

/**
 * Test 4: Read Command Result Screen
 */
async function testReadCommandResult(windowHandle?: number): Promise<ScreenContent | null> {
  logStep('Test 4: Read Command Result Screen', {
    windowHandle,
    includeScreenshot: false,
    parseFields: false,
  });

  const startTime = Date.now();

  try {
    const result = await readScreenContent(windowHandle, false, false);
    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      name: 'Read Command Result',
      success: true,
      duration,
      details: {
        title: result.title,
        contentLength: result.content.length,
        cursorPosition: result.cursor_position,
        messageLine: result.message_line,
      },
    };

    // Verify screen content changed
    if (!result.content || result.content.length === 0) {
      testResult.success = false;
      testResult.error = 'No screen content captured';
    }

    // Check for WRKSYSSTS in content
    if (!result.content.includes('WRKSYSSTS') && !result.content.includes('System Status')) {
      console.warn('⚠️  Expected WRKSYSSTS content not found in screen');
    }

    testResults.push(testResult);
    logResult(testResult);

    if (testResult.success) {
      console.log(`\n✅ Command result screen read successfully`);
      console.log(`   Title: ${result.title}`);
      console.log(`   Content Length: ${result.content.length} chars`);
      console.log(`   Message Line: ${result.message_line}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`\nScreen Content Preview (first 500 chars):`);
      console.log(result.content.substring(0, 500));
      
      return result;
    }

    return null;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({
      name: 'Read Command Result',
      success: false,
      duration,
      error: error.message,
    });
    logResult(testResults[testResults.length - 1]);
    return null;
  }
}

/**
 * Test 5: Test Screenshot Capture
 */
async function testScreenshotCapture(windowHandle?: number): Promise<boolean> {
  logStep('Test 5: Test Screenshot Capture', {
    windowHandle,
    includeScreenshot: true,
  });

  const startTime = Date.now();

  try {
    const result = await readScreenContent(windowHandle, true, false);
    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      name: 'Screenshot Capture',
      success: true,
      duration,
      details: {
        hasScreenshot: !!result.screenshot,
        screenshotLength: result.screenshot?.length || 0,
      },
    };

    // Verify screenshot is returned
    if (!result.screenshot) {
      testResult.success = false;
      testResult.error = 'No screenshot data returned';
    } else {
      // Validate base64 format
      const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
      if (!base64Regex.test(result.screenshot)) {
        testResult.success = false;
        testResult.error = 'Invalid base64 screenshot data';
      }
    }

    testResults.push(testResult);
    logResult(testResult);

    if (testResult.success) {
      console.log(`\n✅ Screenshot captured successfully`);
      console.log(`   Screenshot Length: ${result.screenshot!.length} bytes`);
      console.log(`   Duration: ${duration}ms`);
      
      return true;
    }

    return false;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({
      name: 'Screenshot Capture',
      success: false,
      duration,
      error: error.message,
    });
    logResult(testResults[testResults.length - 1]);
    return false;
  }
}

/**
 * Test 6: Test Field Parsing
 */
async function testFieldParsing(windowHandle?: number): Promise<boolean> {
  logStep('Test 6: Test Field Parsing', {
    windowHandle,
    parseFields: true,
  });

  const startTime = Date.now();

  try {
    const result = await readScreenContent(windowHandle, false, true);
    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      name: 'Field Parsing',
      success: true,
      duration,
      details: {
        hasFields: !!result.fields,
        fieldCount: result.fields?.length || 0,
      },
    };

    // Verify fields are detected
    if (!result.fields || result.fields.length === 0) {
      console.warn('⚠️  No fields detected (may be normal for some screens)');
    } else {
      console.log(`\n📋 Fields detected: ${result.fields.length}`);
      result.fields.slice(0, 5).forEach((field, idx) => {
        console.log(`   Field ${idx + 1}: Row ${field.row}, Col ${field.col}, Length ${field.length}`);
      });
    }

    testResults.push(testResult);
    logResult(testResult);

    if (testResult.success) {
      console.log(`\n✅ Field parsing completed`);
      console.log(`   Fields Found: ${result.fields?.length || 0}`);
      console.log(`   Duration: ${duration}ms`);
      
      return true;
    }

    return false;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({
      name: 'Field Parsing',
      success: false,
      duration,
      error: error.message,
    });
    logResult(testResults[testResults.length - 1]);
    return false;
  }
}

/**
 * Print Test Summary
 */
function printTestSummary() {
  console.log(`\n\n${'='.repeat(80)}`);
  console.log('TEST SUMMARY');
  console.log(`${'='.repeat(80)}\n`);

  const totalTests = testResults.length;
  const passedTests = testResults.filter(r => r.success).length;
  const failedTests = totalTests - passedTests;
  const totalDuration = testResults.reduce((sum, r) => sum + r.duration, 0);

  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed: ${passedTests} ✅`);
  console.log(`Failed: ${failedTests} ❌`);
  console.log(`Total Duration: ${totalDuration}ms`);
  console.log(`Average Duration: ${Math.round(totalDuration / totalTests)}ms\n`);

  console.log('Individual Test Results:');
  console.log('-'.repeat(80));
  testResults.forEach((result, idx) => {
    const status = result.success ? '✅' : '❌';
    console.log(`${idx + 1}. ${status} ${result.name.padEnd(30)} ${result.duration}ms`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });

  console.log('\n' + '='.repeat(80));
  
  // Performance Analysis
  console.log('\nPERFORMANCE ANALYSIS');
  console.log('='.repeat(80));
  
  const launchTest = testResults.find(r => r.name === 'Launch Session');
  const readTests = testResults.filter(r => r.name.includes('Read'));
  const sendTest = testResults.find(r => r.name === 'Send Command');
  
  if (launchTest) {
    const target = TEST_CONFIG.performance.maxLaunchTime;
    const status = launchTest.duration <= target ? '✅' : '⚠️';
    console.log(`${status} Launch + Login: ${launchTest.duration}ms (target: ${target}ms)`);
  }
  
  if (readTests.length > 0) {
    const avgRead = Math.round(readTests.reduce((sum, r) => sum + r.duration, 0) / readTests.length);
    const target = TEST_CONFIG.performance.maxReadTime;
    const status = avgRead <= target ? '✅' : '⚠️';
    console.log(`${status} Screen Reading (avg): ${avgRead}ms (target: ${target}ms)`);
  }
  
  if (sendTest) {
    const target = TEST_CONFIG.performance.maxSendKeysTime;
    const status = sendTest.duration <= target ? '✅' : '⚠️';
    console.log(`${status} Send Keys: ${sendTest.duration}ms (target: ${target}ms)`);
  }
  
  console.log('\n' + '='.repeat(80));
  
  // Overall result
  if (failedTests === 0) {
    console.log('\n🎉 ALL TESTS PASSED! 🎉\n');
    return true;
  } else {
    console.log(`\n⚠️  ${failedTests} TEST(S) FAILED\n`);
    return false;
  }
}

/**
 * Main test execution
 */
async function runIntegrationTest() {
  console.log('\n' + '='.repeat(80));
  console.log('IBM i MCP SERVER - INTEGRATION TEST');
  console.log('Phase 1 + Phase 2 Functionality');
  console.log('='.repeat(80));
  console.log(`\nTest Configuration:`);
  console.log(`  Session: ${TEST_CONFIG.sessionName}`);
  console.log(`  Username: ${TEST_CONFIG.username}`);
  console.log(`  Auto-Login: ${TEST_CONFIG.autoLogin}`);
  console.log(`\nStarting tests at: ${new Date().toISOString()}\n`);

  let windowHandle: number | undefined;

  try {
    // Test 1: Launch Session
    const launchResult = await testLaunchSession();
    if (!launchResult || !launchResult.success) {
      console.error('\n❌ Launch failed. Aborting remaining tests.');
      printTestSummary();
      process.exit(1);
    }
    windowHandle = launchResult.windowHandle;

    await sleep(TEST_CONFIG.delays.betweenTests);

    // Test 2: Read Sign-On Screen
    const signOnScreen = await testReadSignOnScreen(windowHandle);
    if (!signOnScreen) {
      console.error('\n❌ Screen read failed. Continuing with remaining tests...');
    }

    await sleep(TEST_CONFIG.delays.betweenTests);

    // Test 3: Send Command
    const commandSent = await testSendCommand(windowHandle);
    if (!commandSent) {
      console.error('\n❌ Send command failed. Continuing with remaining tests...');
    }

    await sleep(TEST_CONFIG.delays.betweenTests);

    // Test 4: Read Command Result
    const commandResult = await testReadCommandResult(windowHandle);
    if (!commandResult) {
      console.error('\n❌ Command result read failed. Continuing with remaining tests...');
    }

    await sleep(TEST_CONFIG.delays.betweenTests);

    // Test 5: Screenshot Capture
    await testScreenshotCapture(windowHandle);

    await sleep(TEST_CONFIG.delays.betweenTests);

    // Test 6: Field Parsing
    await testFieldParsing(windowHandle);

    // Print summary
    const allPassed = printTestSummary();

    console.log(`\nTest completed at: ${new Date().toISOString()}\n`);

    // Exit with appropriate code
    process.exit(allPassed ? 0 : 1);

  } catch (error: any) {
    console.error('\n❌ FATAL ERROR:', error.message);
    console.error(error.stack);
    printTestSummary();
    process.exit(1);
  }
}

// Run the test
runIntegrationTest();

// Made with Bob