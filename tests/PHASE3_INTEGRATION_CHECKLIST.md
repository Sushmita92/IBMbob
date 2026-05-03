# Phase 3 Integration Checklist

## Pre-Testing Setup

### 1. Compile the Code
```bash
npm run build
```
**Expected:** No compilation errors, all TypeScript files compile successfully.

### 2. Verify File Structure
```
src/
├── ibmi/
│   ├── command-line.ts          ✓ Created
│   ├── command-detector.ts      ✓ Created
│   ├── error-handler.ts         ✓ Created
│   └── safety-checker.ts        ✓ Created
├── tools/
│   ├── execute-command.ts       ✓ Created
│   └── navigate-menu.ts         ✓ Created
└── index.ts                     ✓ Updated
```

## Integration Points to Verify

### 1. Tool Registration
**Check:** `src/index.ts` includes new tools
- [ ] `executeCommandTool` imported
- [ ] `navigateMenuTool` imported
- [ ] Both tools in ListToolsRequestSchema handler
- [ ] Both tools in CallToolRequestSchema handler

### 2. Dependencies
**Check:** All imports resolve correctly
- [ ] `command-line.ts` imports from `send-keys`, `read-screen`, `screen-poller`
- [ ] `execute-command.ts` imports from `command-line`, `safety-checker`
- [ ] `navigate-menu.ts` imports from `send-keys`, `read-screen`, `command-line`
- [ ] All utility imports work

### 3. Type Definitions
**Check:** All types are properly defined
- [ ] `CommandExecutionResult` interface
- [ ] `ErrorInfo` interface
- [ ] `SafetyCheckResult` interface
- [ ] All return types match tool schemas

## Functional Integration Tests

### Test 1: Launch Session → Execute Command
```typescript
// 1. Launch session
const launchResult = await launch_ibmi_session({
  session_name: "system_Name"
});

// 2. Execute command
const cmdResult = await execute_command({
  command: "DSPLIBL",
  window_handle: launchResult.window_handle
});

// Verify: Command executes successfully
```

### Test 2: Execute Command → Read Screen
```typescript
// 1. Execute command
const cmdResult = await execute_command({
  command: "WRKSYSSTS",
  window_handle: windowHandle
});

// 2. Read screen
const screenResult = await read_screen({
  window_handle: windowHandle
});

// Verify: Screen content matches command output
```

### Test 3: Navigate Menu → Execute Command
```typescript
// 1. Navigate to menu
const navResult = await navigate_menu({
  menu_path: ["MAIN"],
  window_handle: windowHandle
});

// 2. Execute command from menu
const cmdResult = await execute_command({
  command: "DSPLIBL",
  window_handle: windowHandle
});

// Verify: Both operations succeed
```

### Test 4: Command Sequence
```typescript
// Execute multiple commands in sequence
const cmd1 = await execute_command({ command: "DSPLIBL", window_handle });
const cmd2 = await execute_command({ command: "WRKSYSSTS", window_handle });
const cmd3 = await execute_command({ command: "WRKACTJOB", window_handle });

// Verify: All commands execute without interference
```

### Test 5: Error Handling Chain
```typescript
// 1. Execute invalid command
const errorResult = await execute_command({
  command: "INVALIDCMD",
  window_handle: windowHandle
});

// 2. Execute valid command after error
const validResult = await execute_command({
  command: "DSPLIBL",
  window_handle: windowHandle
});

// Verify: System recovers from error
```

## Safety Integration Tests

### Test 6: Safety Check Integration
```typescript
// Test destructive command blocking
const destructiveResult = await execute_command({
  command: "DLTF FILE(TEST)",
  window_handle: windowHandle
});

// Verify: Command blocked, error message clear
// Expected: success: false, safety_check: "⛔ BLOCKED"
```

### Test 7: Warning System
```typescript
// Test command with warnings
const warningResult = await execute_command({
  command: "CHGSYSVAL SYSVAL(QDATE)",
  window_handle: windowHandle
});

// Verify: Warnings displayed
// Expected: safety_check includes "⚠️ CAUTION" or "⚠️ WARNING"
```

## Error Detection Integration

### Test 8: Error Code Recognition
```typescript
// Execute command that will error
const errorCmd = await execute_command({
  command: "DSPOBJ OBJ(NONEXISTENT)",
  window_handle: windowHandle
});

// Verify: Error code detected (CPF, MCH, SQL, or RNX)
// Verify: Error message extracted
```

### Test 9: Message Line Parsing
```typescript
// Execute command and check message line parsing
const result = await execute_command({
  command: "DSPLIBL",
  window_handle: windowHandle
});

// Read screen to verify message line
const screen = await read_screen({ window_handle });

// Verify: Message line properly parsed
```

## Performance Integration

### Test 10: Timeout Handling
```typescript
// Test with short timeout
const timeoutResult = await execute_command({
  command: "DSPLIBL",
  window_handle: windowHandle,
  timeout_seconds: 1
});

// Verify: Proper timeout handling
```

### Test 11: Command Completion Detection
```typescript
// Test command completion detection
const startTime = Date.now();
const result = await execute_command({
  command: "WRKSYSSTS",
  window_handle: windowHandle
});
const duration = Date.now() - startTime;

// Verify: Completion detected within reasonable time
// Expected: duration < 10000ms
```

## Menu Navigation Integration

### Test 12: Menu Navigation Flow
```typescript
// Navigate through menus
const nav1 = await navigate_menu({
  menu_path: ["MAIN"],
  window_handle: windowHandle
});

const nav2 = await navigate_menu({
  menu_path: ["MAIN", "PROGRAM"],
  window_handle: windowHandle
});

// Verify: Navigation path tracked correctly
```

### Test 13: Menu Options
```typescript
// Navigate and select option
const navResult = await navigate_menu({
  menu_path: ["MAIN"],
  option_numbers: ["1"],
  window_handle: windowHandle
});

// Verify: Option selected, screen changed
```

## Logging Integration

### Test 14: Verify Logging
- [ ] Check logs for command execution
- [ ] Check logs for safety checks
- [ ] Check logs for error detection
- [ ] Check logs for menu navigation
- [ ] Verify log levels appropriate

## Configuration Integration

### Test 15: Rules Configuration
- [ ] Destructive commands loaded from rules.json
- [ ] Confirmation commands loaded from rules.json
- [ ] Warning categories loaded from rules.json
- [ ] Default timeout loaded from rules.json

### Test 16: Skills Configuration
- [ ] F21 key mapping used
- [ ] Error codes recognized (CPF, MCH, SQL, RNX)
- [ ] Common commands known

## Edge Cases

### Test 17: Empty/Invalid Inputs
```typescript
// Test empty command
const empty = await execute_command({
  command: "",
  window_handle: windowHandle
});

// Test empty menu path
const emptyNav = await navigate_menu({
  menu_path: [],
  window_handle: windowHandle
});

// Verify: Proper validation errors
```

### Test 18: Missing Window Handle
```typescript
// Test without window handle
const noHandle = await execute_command({
  command: "DSPLIBL"
  // window_handle missing
});

// Verify: Clear error message
```

## Success Criteria

Phase 3 integration is successful if:
- ✅ All tools compile without errors
- ✅ All tools registered in MCP server
- ✅ Command execution works with existing tools
- ✅ Menu navigation works independently
- ✅ Safety checks prevent destructive operations
- ✅ Error detection recognizes IBM i error codes
- ✅ Integration with Phase 2 tools seamless
- ✅ Logging provides adequate debugging info
- ✅ Configuration properly loaded and used
- ✅ Performance meets benchmarks

## Post-Integration Tasks

1. **Update README.md**
   - Add execute_command documentation
   - Add navigate_menu documentation
   - Update examples

2. **Update package.json**
   - Verify version number
   - Update description if needed

3. **Create Release Notes**
   - Document new features
   - List breaking changes (if any)
   - Provide migration guide

4. **Prepare for Phase 4**
   - Review Phase 4 requirements
   - Plan form filling implementation
   - Identify dependencies

## Notes

- All tests should be run with actual IBM i system
- Window handle must be valid from active session
- Some tests may need adjustment based on system configuration
- Error messages may vary by IBM i version
- Performance may vary based on system load

---

**Created:** May 2, 2026  
**Phase:** 3 Integration Testing  
**Status:** Ready for Testing