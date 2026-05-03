# Manual Testing Guide - IBM i MCP Server

This guide provides step-by-step instructions for manually testing the IBM i MCP Server Phase 1 and Phase 2 functionality.

## Prerequisites

1. **IBM i Access Client Solutions (ACS)** installed
2. **Session file** configured (`.hod` file)
3. **Valid credentials** for IBM i system
4. **PowerShell** available on Windows
5. **Node.js** and TypeScript installed
6. **Project built** (`npm run build`)

## Test Environment Setup

### 1. Configure Session

Edit `config/sessions.json`:

```json
{
  "sessions": [
    {
      "name": "system_Name",
      "displayName": "IBM i Test System",
      "sessionFile": "C:\\Path\\To\\system_Name.hod",
      "defaultUsername": "user_id_pwd",
      "defaultPassword": "user_id_pwd",
      "description": "Test system for integration testing",
      "autoLogin": true,
      "timing": {
        "launchDelay": 4000,
        "windowFocusDelay": 1000,
        "keystrokeDelay": 500
      }
    }
  ],
  "defaultSession": "system_Name"
}
```

### 2. Build the Project

```powershell
npm run build
```

## Manual Test Procedures

### Test 1: Launch ACS Session

**Objective:** Verify that ACS launches and auto-login works.

**Steps:**

1. Open PowerShell in project directory
2. Run the launch script directly:
   ```powershell
   .\scripts\launch-acs.ps1 -SessionFile "C:\Path\To\system_Name.hod" -Username "user_id_pwd" -Password "user_id_pwd" -AutoLogin
   ```

**Expected Results:**
- ✅ ACS window opens
- ✅ JSON output shows success
- ✅ `processId` is returned
- ✅ `windowHandle` is returned
- ✅ User is logged into IBM i
- ✅ Sign-on screen is displayed or command line is ready

**Example Output:**
```json
{
  "success": true,
  "processId": 12345,
  "windowHandle": 67890,
  "message": "Session launched and login completed successfully"
}
```

**Troubleshooting:**
- If ACS doesn't launch: Check session file path
- If login fails: Verify credentials
- If window handle is 0: ACS may not have focus, try clicking the window

---

### Test 2: Capture Screen

**Objective:** Verify screen capture and OCR functionality.

**Steps:**

1. Ensure ACS session is running from Test 1
2. Run the capture script:
   ```powershell
   .\scripts\capture-screen.ps1
   ```
3. Check the output directory for screenshot

**Expected Results:**
- ✅ Screenshot file created in `temp/` directory
- ✅ JSON output shows success
- ✅ Image dimensions are reasonable (e.g., 800x600+)
- ✅ Screenshot shows IBM i screen content

**Example Output:**
```json
{
  "success": true,
  "path": "C:\\...\\temp\\screen_20260502_220430.png",
  "width": 1024,
  "height": 768,
  "windowHandle": 67890,
  "message": "Screen captured successfully"
}
```

**Troubleshooting:**
- If capture fails: Ensure ACS window is visible (not minimized)
- If image is black: ACS may be using hardware acceleration (disable in ACS settings)
- If temp directory doesn't exist: Create it manually

---

### Test 3: Read Screen with OCR

**Objective:** Verify OCR extracts text from screen.

**Steps:**

1. With ACS session running, use Node.js to test screen reading:
   ```powershell
   node -e "import('./dist/automation/screen-reader.js').then(m => m.readScreen().then(r => console.log(JSON.stringify(r, null, 2))))"
   ```

**Expected Results:**
- ✅ Screen content is extracted as text
- ✅ Title line is identified
- ✅ Message line (line 24) is extracted
- ✅ Cursor position is detected
- ✅ Content is readable and matches screen
- ✅ Operation completes in < 2 seconds

**Example Output:**
```json
{
  "title": "system_Name - Sign On",
  "content": "                            Sign On\n...",
  "cursor_position": {
    "row": 6,
    "col": 17
  },
  "message_line": ""
}
```

**Troubleshooting:**
- If OCR fails: Install Tesseract OCR
- If text is garbled: Check screen resolution and font size
- If slow: Reduce screen resolution or optimize Tesseract settings

---

### Test 4: Send Keystrokes

**Objective:** Verify keystrokes are sent to ACS window.

**Steps:**

1. With ACS session at command line, run:
   ```powershell
   .\scripts\send-keys.ps1 -Keys "WRKSYSSTS{ENTER}"
   ```
2. Observe ACS window for command execution

**Expected Results:**
- ✅ Command is typed into ACS window
- ✅ Enter key is pressed
- ✅ WRKSYSSTS screen is displayed
- ✅ JSON output shows success

**Example Output:**
```json
{
  "success": true,
  "message": "Keys sent successfully",
  "keys": "WRKSYSSTS{ENTER}"
}
```

**Troubleshooting:**
- If keys don't appear: Ensure ACS window has focus
- If wrong window receives keys: Specify window handle explicitly
- If special keys don't work: Check key syntax (e.g., `{ENTER}`, `{F3}`)

---

### Test 5: Complete Workflow Test

**Objective:** Test the complete workflow from launch to command execution.

**Steps:**

1. Close any existing ACS sessions
2. Run each step in sequence:
   ```powershell
   # Step 1: Launch
   .\scripts\launch-acs.ps1 -SessionFile "C:\Path\To\system_Name.hod" -Username "user_id_pwd" -Password "user_id_pwd" -AutoLogin
   
   # Wait 5 seconds for login
   Start-Sleep -Seconds 5
   
   # Step 2: Read initial screen
   node -e "import('./dist/automation/screen-reader.js').then(m => m.readScreen().then(r => console.log('Title:', r.title)))"
   
   # Step 3: Send command
   .\scripts\send-keys.ps1 -Keys "DSPMSG{ENTER}"
   
   # Wait 2 seconds
   Start-Sleep -Seconds 2
   
   # Step 4: Read result screen
   node -e "import('./dist/automation/screen-reader.js').then(m => m.readScreen().then(r => console.log('Content:', r.content.substring(0, 200))))"
   ```

**Expected Results:**
- ✅ All steps complete successfully
- ✅ Screen content changes after command
- ✅ Total time < 15 seconds
- ✅ No errors in any step

---

### Test 6: Screenshot with Screen Read

**Objective:** Verify screenshot can be included with screen read.

**Steps:**

1. Modify screen reader call to include screenshot:
   ```powershell
   node -e "import('./dist/automation/screen-reader.js').then(m => m.readScreen(undefined, true).then(r => console.log('Screenshot length:', r.screenshot?.length)))"
   ```

**Expected Results:**
- ✅ Screenshot data is returned as base64
- ✅ Screenshot length > 10000 bytes
- ✅ Screenshot is valid base64 string

---

### Test 7: Field Parsing

**Objective:** Verify field detection on input screens.

**Steps:**

1. Navigate to a screen with input fields (e.g., sign-on screen)
2. Run screen reader with field parsing:
   ```powershell
   node -e "import('./dist/automation/screen-reader.js').then(m => m.readScreen(undefined, false, true).then(r => console.log('Fields:', r.fields?.length)))"
   ```

**Expected Results:**
- ✅ Fields are detected (if present on screen)
- ✅ Field positions are reasonable
- ✅ Field count matches visual inspection

---

## Performance Benchmarks

Record the following metrics during testing:

| Operation | Target | Actual | Pass/Fail |
|-----------|--------|--------|-----------|
| Launch + Login | < 10s | _____ | _____ |
| Screen Capture | < 2s | _____ | _____ |
| OCR Processing | < 2s | _____ | _____ |
| Send Keys | < 1s | _____ | _____ |
| Total Workflow | < 15s | _____ | _____ |

## Common Issues and Solutions

### Issue: ACS Window Not Found

**Symptoms:** Window handle is 0 or null

**Solutions:**
1. Ensure ACS is running and visible
2. Click on ACS window to give it focus
3. Check window title matches expected pattern
4. Try specifying window handle explicitly

### Issue: OCR Returns Garbage Text

**Symptoms:** Screen content is unreadable or incorrect

**Solutions:**
1. Increase ACS font size (Edit > Preferences > Display)
2. Use a monospace font (Courier New recommended)
3. Ensure screen resolution is adequate (1024x768 minimum)
4. Check Tesseract is installed correctly
5. Try different Tesseract PSM modes

### Issue: Keystrokes Not Sent

**Symptoms:** Keys don't appear in ACS window

**Solutions:**
1. Ensure ACS window has focus
2. Add delay between keystrokes
3. Check special key syntax
4. Verify window handle is correct
5. Try running PowerShell as administrator

### Issue: Login Fails

**Symptoms:** Auto-login doesn't complete

**Solutions:**
1. Verify credentials are correct
2. Increase launch delay in config
3. Check session file is valid
4. Ensure IBM i system is accessible
5. Try manual login first to verify credentials

### Issue: Performance is Slow

**Symptoms:** Operations take longer than expected

**Solutions:**
1. Reduce screen resolution
2. Optimize Tesseract settings
3. Use faster OCR PSM mode
4. Reduce delays in configuration
5. Close other applications

## Test Checklist

Use this checklist to track manual testing progress:

- [ ] Test 1: Launch ACS Session
- [ ] Test 2: Capture Screen
- [ ] Test 3: Read Screen with OCR
- [ ] Test 4: Send Keystrokes
- [ ] Test 5: Complete Workflow
- [ ] Test 6: Screenshot with Screen Read
- [ ] Test 7: Field Parsing
- [ ] Performance benchmarks recorded
- [ ] All issues documented
- [ ] Screenshots captured for evidence

## Evidence Collection

For each test, collect:

1. **Screenshots** of ACS window at each step
2. **Console output** from each command
3. **Timing measurements** for performance analysis
4. **Error messages** if any failures occur
5. **System information** (Windows version, ACS version, etc.)

## Reporting Results

Document your findings in `INTEGRATION_TEST_REPORT.md` including:

- Test environment details
- Pass/fail status for each test
- Performance metrics
- Issues encountered
- Screenshots and evidence
- Recommendations for improvements

---

**Last Updated:** 2026-05-02  
**Version:** 1.0  
**Author:** Bob (IBM i MCP Server Team)