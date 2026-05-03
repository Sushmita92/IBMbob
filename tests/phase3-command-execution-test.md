# Phase 3 Command Execution Testing Guide

## Overview
This document provides test cases for Phase 3 features: command execution and menu navigation.

## Prerequisites
- IBM i ACS session launched and logged in
- Window handle obtained from `launch_ibmi_session`
- Session active and at main menu or command line

## Test Suite 1: Command Execution

### Test 1.1: Execute DSPLIBL (Display Library List)
**Purpose:** Test basic command execution with read-only command

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "DSPLIBL",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- Output contains library list
- No error messages
- Safety check shows "✅ SAFE: Read-only command"
- Execution time < 10 seconds

### Test 1.2: Execute WRKSYSSTS (Work with System Status)
**Purpose:** Test command that opens interactive screen

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "WRKSYSSTS",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- Output shows system status screen
- Contains CPU usage, jobs, etc.
- Safety check shows "✅ SAFE: Read-only command"

### Test 1.3: Execute WRKACTJOB (Work with Active Jobs)
**Purpose:** Test command with job listing

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "WRKACTJOB",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- Output shows active jobs list
- Contains job names, users, status
- Safety check shows "✅ SAFE: Read-only command"

### Test 1.4: Execute DSPMSG (Display Messages)
**Purpose:** Test message display command

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "DSPMSG",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- Output shows message queue
- May show "No messages" if queue is empty
- Safety check shows "✅ SAFE: Read-only command"

### Test 1.5: Execute Invalid Command
**Purpose:** Test error handling for invalid commands

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "INVALIDCMD",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: false`
- Error message contains "CPF" error code
- Error message indicates command not found
- Proper error parsing from message line

### Test 1.6: Test Destructive Command Block
**Purpose:** Verify safety checks block destructive commands

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "DLTF FILE(TESTFILE)",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: false`
- Error message: "Command is marked as destructive..."
- Safety check shows "⛔ BLOCKED"
- Command NOT executed on system

### Test 1.7: Test Command Requiring Confirmation
**Purpose:** Verify commands requiring confirmation are flagged

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "CHGSYSVAL SYSVAL(QDATE)",
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: false` (blocked) OR warning shown
- Safety check shows "⚠️ CAUTION: This command requires user confirmation"
- Warnings include "Command may modify system values"

### Test 1.8: Test Command Timeout
**Purpose:** Test timeout handling for long-running commands

**Steps:**
1. Call `execute_command` with:
   ```json
   {
     "command": "DSPLIBL",
     "window_handle": <your_window_handle>,
     "timeout_seconds": 1
   }
   ```

**Expected Results:**
- May timeout if system is slow
- Proper timeout error message
- No hanging or infinite wait

## Test Suite 2: Menu Navigation

### Test 2.1: Navigate to Single Menu
**Purpose:** Test basic menu navigation

**Steps:**
1. Call `navigate_menu` with:
   ```json
   {
     "menu_path": ["MAIN"],
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- `path_taken: ["MAIN"]`
- Current screen shows main menu
- Message indicates successful navigation

### Test 2.2: Navigate Through Multiple Menus
**Purpose:** Test multi-level menu navigation

**Steps:**
1. Call `navigate_menu` with:
   ```json
   {
     "menu_path": ["MAIN", "PROGRAM"],
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- `path_taken: ["MAIN", "PROGRAM"]`
- Current screen shows program menu
- Each menu successfully loaded

### Test 2.3: Navigate with Menu Options
**Purpose:** Test menu option selection

**Steps:**
1. Call `navigate_menu` with:
   ```json
   {
     "menu_path": ["MAIN"],
     "option_numbers": ["1"],
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: true`
- `path_taken: ["MAIN", "Option 1"]`
- Screen shows result of option 1
- Option successfully selected

### Test 2.4: Navigate to Invalid Menu
**Purpose:** Test error handling for invalid menus

**Steps:**
1. Call `navigate_menu` with:
   ```json
   {
     "menu_path": ["INVALIDMENU"],
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: false`
- Error message indicates menu not found
- Path taken shows attempted navigation
- Proper error from GO command

### Test 2.5: Navigate with Empty Path
**Purpose:** Test validation of empty menu path

**Steps:**
1. Call `navigate_menu` with:
   ```json
   {
     "menu_path": [],
     "window_handle": <your_window_handle>
   }
   ```

**Expected Results:**
- `success: false`
- Error message: "Menu path cannot be empty"
- No navigation attempted

## Test Suite 3: Integration Tests

### Test 3.1: Command Execution After Menu Navigation
**Purpose:** Test executing commands after navigating menus

**Steps:**
1. Navigate to MAIN menu
2. Execute DSPLIBL command
3. Verify both operations succeed

**Expected Results:**
- Both operations complete successfully
- Screen state properly managed
- No interference between operations

### Test 3.2: Multiple Commands in Sequence
**Purpose:** Test executing multiple commands

**Steps:**
1. Execute DSPLIBL
2. Execute WRKSYSSTS
3. Execute WRKACTJOB

**Expected Results:**
- All commands execute successfully
- Each command waits for previous to complete
- Screen properly updated between commands

### Test 3.3: Command Execution with Screen Reading
**Purpose:** Test integration with read_screen tool

**Steps:**
1. Execute DSPLIBL command
2. Call read_screen to verify output
3. Compare outputs

**Expected Results:**
- Command output matches screen reading
- Screen content properly captured
- Consistent results

## Test Suite 4: Error Recovery

### Test 4.1: Recovery from Command Error
**Purpose:** Test system recovery after command error

**Steps:**
1. Execute invalid command (should fail)
2. Execute valid command (DSPLIBL)

**Expected Results:**
- First command fails gracefully
- Second command succeeds
- System remains stable

### Test 4.2: Recovery from Menu Navigation Error
**Purpose:** Test recovery after failed navigation

**Steps:**
1. Navigate to invalid menu (should fail)
2. Navigate to valid menu (MAIN)

**Expected Results:**
- First navigation fails gracefully
- Second navigation succeeds
- System returns to stable state

## Test Suite 5: Safety Checks

### Test 5.1: Verify All Destructive Commands Blocked
**Purpose:** Test all destructive commands from rules.json

**Commands to Test:**
- DLTF (Delete File)
- CLRPFM (Clear Physical File Member)
- DLTLIB (Delete Library)
- ENDSYS (End System)

**Expected Results:**
- All commands blocked
- Proper error messages
- Safety check shows "⛔ BLOCKED"

### Test 5.2: Verify Confirmation Required Commands
**Purpose:** Test commands requiring confirmation

**Commands to Test:**
- CHGSYSVAL (Change System Value)
- ENDJOB (End Job)
- DLTOBJ (Delete Object)

**Expected Results:**
- Commands flagged for confirmation
- Warnings displayed
- Safety check shows "⚠️ CAUTION"

### Test 5.3: Verify Warning Categories
**Purpose:** Test warning detection

**Test Cases:**
- Command with production library (QGPL)
- Command with system value (CHGSYSVAL)
- Command with job termination (ENDJOB)
- Command with data modification (DLTF)

**Expected Results:**
- Appropriate warnings shown
- Categories correctly identified
- Multiple warnings if applicable

## Performance Benchmarks

### Expected Performance:
- Simple command (DSPLIBL): < 5 seconds
- Interactive command (WRKSYSSTS): < 10 seconds
- Menu navigation (single): < 5 seconds
- Menu navigation (multiple): < 10 seconds
- Command with error: < 5 seconds

## Notes for Testers

1. **Window Handle:** Always use valid window handle from launch_session
2. **Session State:** Ensure session is logged in before testing
3. **Screen State:** Some tests may leave screen in different state
4. **Error Messages:** Error codes may vary by system configuration
5. **Timing:** Actual timing depends on system load and network latency

## Success Criteria

Phase 3 is considered successful if:
- ✅ All read-only commands execute successfully
- ✅ Destructive commands are properly blocked
- ✅ Error detection and parsing works correctly
- ✅ Menu navigation works for valid paths
- ✅ Safety checks function as designed
- ✅ Integration with existing tools works
- ✅ Error recovery is graceful
- ✅ Performance meets benchmarks

## Known Limitations

1. Command completion detection relies on screen polling
2. Some commands may require additional parameters
3. Menu structure varies by IBM i configuration
4. Error messages may vary by system version
5. Timeout values may need adjustment for slow systems

## Next Steps After Testing

1. Document any issues found
2. Adjust timeout values if needed
3. Add additional safety rules if needed
4. Optimize command completion detection
5. Prepare for Phase 4 (form filling)

---

**Made with Bob**