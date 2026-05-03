# Phase 2 Critical Issues - Testing Guide

## Overview

This document provides step-by-step instructions for testing the fixes implemented for Phase 2 critical issues.

## Prerequisites

1. **ACS Session Running**: Ensure IBM i ACS is installed and a session is configured
2. **Compiled Code**: Run `npm run build` to compile TypeScript
3. **Test Credentials**: Have valid IBM i credentials (user_id_pwd/user_id_pwd or your credentials)

---

## Issue #1: Window Handle Format Fix

### What Was Fixed
- **Problem**: PowerShell returned `[true, 329380]` instead of `329380`
- **Solution**: Modified `scripts/launch-acs.ps1` line 101 to return only the window handle as Int64
- **Change**: `return [Int64]$acsWindow.MainWindowHandle` (removed intermediate variable)

### How to Test

#### Test 1: Manual PowerShell Script Test
```powershell
# Run the launch script manually
powershell.exe -ExecutionPolicy Bypass -File "scripts/launch-acs.ps1" `
  -SessionFile "C:\path\to\your\session.ws" `
  -Username "user_id_pwd" `
  -Password "user_id_pwd" `
  -AutoLogin
```

**Expected Output:**
```json
{
  "success": true,
  "processId": 12345,
  "windowHandle": 329380,
  "message": "ACS session launched and login completed"
}
```

**Verify:**
- ✅ `windowHandle` is a NUMBER (not an array)
- ✅ No `[true, ...]` format
- ✅ JSON is valid and parseable

#### Test 2: Integration Test
```bash
npm run test:integration
```

**Expected:**
- ✅ Test 1 (Launch Session) should PASS
- ✅ Window handle should be a clean integer
- ✅ Subsequent screen reading tests should not fail with type conversion errors

---

## Issue #2: Login Timing Fix

### What Was Fixed
- **Problem**: Commands sent before login completed, causing errors
- **Solution**: 
  - Created `src/utils/login-detector.ts` with `waitForLogin()` function
  - Updated `src/tools/launch-session.ts` to wait for login completion
  - Uses screen reading to detect login success/failure

### How to Test

#### Test 1: Launch with Auto-Login
```bash
# This will now wait for login to complete before returning
npm run test:integration
```

**Expected Behavior:**
1. ACS launches
2. Credentials are sent
3. **NEW**: System waits for login to complete (polls screen every 2 seconds)
4. Returns only when:
   - Login success detected (Main Menu, Command prompt, etc.)
   - Login failure detected (error messages)
   - Timeout (30 seconds)

**Verify:**
- ✅ Launch takes longer (includes login wait time)
- ✅ No "CPF1120 - User WRKSYSSTS does not exist" error
- ✅ Commands are sent to command line, not login screen
- ✅ Login success message in logs

#### Test 2: Login Detection Indicators
The system looks for these success indicators:
- "Main Menu"
- "IBM i Main Menu"
- "Selection or command"
- "==>" (command prompt)
- "Command ==>"

And these failure indicators:
- "not correct"
- "CPF1120" (user/password error)
- "Sign On" (still on login screen)

**Manual Verification:**
1. Launch ACS with auto-login
2. Check logs for: `"Login success detected: <indicator>"`
3. Verify the detected indicator matches what's on screen

---

## Issue #3: Screen Reading Verification

### What Was Fixed
- **Problem**: Screen reading code existed but was NEVER TESTED end-to-end
- **Solution**: 
  - Created `tests/verify-screen-reading.ts` comprehensive test script
  - Tests screen capture, OCR, and full workflow independently

### How to Test

#### Test 1: Screen Capture Only
```powershell
# Test PowerShell screen capture script directly
powershell.exe -ExecutionPolicy Bypass -File "scripts/capture-screen.ps1"
```

**Expected Output:**
```json
{
  "success": true,
  "path": "C:\\Users\\...\\acs_screen_20260502_164500.png",
  "width": 1024,
  "height": 768,
  "windowHandle": 329380,
  "message": "Screenshot captured successfully"
}
```

**Verify:**
- ✅ Screenshot file exists at the path
- ✅ File is a valid PNG image
- ✅ Image shows ACS window content
- ✅ Window handle is a number

#### Test 2: Full Screen Reading Verification
```bash
# Run comprehensive screen reading tests
npm run test:screen-reading
```

This will run three tests:
1. **Screen Capture Test**: Captures screenshot of ACS window
2. **OCR Extraction Test**: Extracts text from screenshot using Tesseract
3. **Full Screen Reading Test**: Complete workflow with parsing

**Expected Output:**
```
================================================================================
SCREEN READING VERIFICATION REPORT
================================================================================

Total Tests: 3
Passed: 3 ✅
Failed: 0 ❌
Success Rate: 100.0%

Test Results:
--------------------------------------------------------------------------------

1. Screen Capture: ✅ PASS
   Duration: 500ms
   Details: Screenshot saved to C:\...\acs_screen_20260502.png, 1024x768px

2. OCR Text Extraction: ✅ PASS
   Duration: 1500ms
   Details: Extracted 1920 characters, 24 lines

3. Full Screen Reading: ✅ PASS
   Duration: 1800ms
   Details: Title: "Sign On", 2 fields, 1800ms

================================================================================
PERFORMANCE ANALYSIS
================================================================================

Average Duration: 1267ms
Full Screen Read: 1800ms ✅ (< 2s target)

================================================================================
RECOMMENDATIONS
================================================================================

✅ All tests passed! Screen reading is functional.
```

**Verify:**
- ✅ All 3 tests pass
- ✅ OCR extracts readable text
- ✅ Full screen read completes in < 2 seconds
- ✅ Screen content is properly formatted (24 lines × 80 columns)
- ✅ Title, cursor position, and message line are detected

#### Test 3: OCR Accuracy Check

After running the verification test, check the saved files:

1. **Screenshot**: `C:\Users\...\Temp\acs_screen_*.png`
   - Open in image viewer
   - Verify it shows ACS screen clearly

2. **Extracted Text**: `C:\Users\...\Temp\acs_screen_*_extracted.txt`
   - Open in text editor
   - Compare with actual screen content
   - Calculate accuracy: (correct characters / total characters) × 100%

**Target OCR Accuracy**: > 90%

**Common OCR Issues:**
- Lowercase 'l' vs uppercase 'I'
- Number '0' vs letter 'O'
- Special characters may be misread
- Spacing may be inconsistent

#### Test 4: Screen Reading with Different Screens

Test screen reading on various IBM i screens:

1. **Sign-On Screen**
   ```bash
   # Launch ACS without auto-login
   # Run screen reading test
   ```

2. **Main Menu**
   ```bash
   # Launch with auto-login
   # Wait for main menu
   # Run screen reading test
   ```

3. **Command Line**
   ```bash
   # Navigate to command line
   # Run screen reading test
   ```

4. **WRKACTJOB Screen**
   ```bash
   # Run WRKACTJOB command
   # Run screen reading test
   ```

**Verify for Each Screen:**
- ✅ Title is correctly identified
- ✅ Content is readable
- ✅ Message line is captured
- ✅ Cursor position is reasonable
- ✅ Performance < 2 seconds

---

## Integration Test

### Full Workflow Test

Run the complete integration test to verify all fixes work together:

```bash
npm run test:integration
```

**Expected Results:**

| Test # | Test Name | Expected Result |
|--------|-----------|-----------------|
| 1 | Launch Session | ✅ PASS - Window handle is clean integer |
| 2 | Read Sign-On Screen | ✅ PASS - Screen content captured |
| 3 | Send Command | ✅ PASS - Command sent to command line (not login) |
| 4 | Read Command Result | ✅ PASS - Command output captured |
| 5 | Screenshot Capture | ✅ PASS - Screenshot saved |
| 6 | Field Parsing | ✅ PASS - Fields detected |

**Success Criteria:**
- ✅ 6/6 tests pass (100%)
- ✅ No window handle format errors
- ✅ No login timing errors
- ✅ Screen reading works end-to-end
- ✅ Total workflow time < 15 seconds

---

## Performance Metrics

### Target Performance

| Operation | Target | Acceptable |
|-----------|--------|------------|
| Launch + Login | < 10s | < 15s |
| Screen Reading | < 2s | < 3s |
| Send Keys | < 1s | < 2s |
| **Total Workflow** | **< 15s** | **< 20s** |

### How to Measure

The integration test automatically measures and reports timing:

```
Performance Analysis
--------------------------------------------------------------------------------
Launch + Login:     9,433ms  ✅ (target: 10,000ms)
Screen Reading:     1,800ms  ✅ (target: 2,000ms)
Send Keys:          1,585ms  ⚠️  (target: 1,000ms, 58.5% over)
Total Workflow:    14,500ms  ✅ (target: 15,000ms)
```

---

## Troubleshooting

### Issue: Screen Capture Fails

**Symptoms:**
- "ACS window not found" error
- Screenshot is blank or black

**Solutions:**
1. Ensure ACS session is running and visible
2. Bring ACS window to foreground
3. Check window title matches pattern (contains "system_Name" or "IBM i Access")
4. Try providing window handle explicitly

### Issue: OCR Returns Garbage Text

**Symptoms:**
- Extracted text is unreadable
- Characters are wrong
- Text is jumbled

**Solutions:**
1. Check screenshot quality (should be clear and sharp)
2. Verify Tesseract.js is installed: `npm list tesseract.js`
3. Try adjusting image preprocessing in `screen-reader.ts`
4. Ensure ACS window is not minimized or obscured

### Issue: Login Detection Times Out

**Symptoms:**
- "Login timeout: Could not verify login completion" error
- Takes full 30 seconds then fails

**Solutions:**
1. Check credentials are correct
2. Verify login actually completes (check ACS window manually)
3. Check if screen indicators match (see login-detector.ts)
4. Increase timeout if system is slow
5. Check OCR is working (may not be reading screen correctly)

### Issue: Commands Sent to Wrong Screen

**Symptoms:**
- Commands appear in username field
- "User WRKSYSSTS does not exist" error

**Solutions:**
1. Verify login detection is working
2. Check logs for "Login success detected" message
3. Increase login wait time if needed
4. Manually verify login completes before sending commands

---

## Test Evidence Checklist

When testing is complete, collect this evidence:

- [ ] Screenshot of successful integration test output
- [ ] Log file showing all tests passing
- [ ] Performance metrics (timing data)
- [ ] OCR accuracy measurement (% correct)
- [ ] Sample extracted text files
- [ ] Sample screenshots from different screens
- [ ] Window handle format verification (JSON output)
- [ ] Login detection logs showing success indicators

---

## Success Criteria Summary

Phase 2 is complete when:

- ✅ Window handle format is correct (integer, not array)
- ✅ Login detection works reliably (waits for completion)
- ✅ Screen reading works end-to-end (capture + OCR + parse)
- ✅ OCR accuracy is acceptable (>90%)
- ✅ Performance meets targets (< 2 seconds for screen read)
- ✅ Integration tests pass (6/6 tests)
- ✅ All tools work together seamlessly

---

**Next Steps After Testing:**

1. Document test results in `tests/PHASE2_TEST_RESULTS.md`
2. Update `tests/INTEGRATION_TEST_REPORT.md` with new results
3. Create evidence package (screenshots, logs, metrics)
4. Proceed to Phase 3 implementation

---

*Made with Bob - IBM i MCP Server Phase 2 Testing*