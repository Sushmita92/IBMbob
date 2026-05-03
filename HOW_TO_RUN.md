# How to Run IBM i MCP Server

This guide will walk you through setting up and running the IBM i MCP Server from scratch.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Configuration](#configuration)
4. [Building the Project](#building-the-project)
5. [Running the Server](#running-the-server)
6. [Testing](#testing)
7. [Using with Claude Desktop](#using-with-claude-desktop)
8. [Troubleshooting](#troubleshooting)
9. [Next Steps](#next-steps)

---

## Prerequisites

### 1. Check Node.js Installation

```powershell
node --version
```

**Required:** Node.js 18.0.0 or higher

**If not installed:**
- Download from: https://nodejs.org/
- Install LTS version
- Restart terminal after installation

### 2. Check PowerShell

```powershell
$PSVersionTable.PSVersion
```

**Required:** PowerShell 5.1 or higher (built into Windows 11)

### 3. IBM i Access Client Solutions (ACS)

**Check if installed:**
- Look for ACS in Start Menu
- Or check: `C:\Program Files (x86)\IBM\Client Access\`

**If not installed:**
- Download from IBM website
- Install with default settings
- Create at least one 5250 session (.hod file)

### 4. Verify Project Location

Your project is at:
```
c:\Users\ssingh3\OneDrive\IBMbob
```

---

## Initial Setup

### Step 1: Open PowerShell in Project Directory

```powershell
cd "c:\Users\ssingh3\OneDrive\IBMbob"
```

### Step 2: Install Dependencies

```powershell
npm install
```

**Expected output:**
- Downloads and installs all required packages
- Creates `node_modules` folder
- May take 2-3 minutes

**If you see execution policy error:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Step 3: Install Test Dependencies

```powershell
cmd /c "npm install --save-dev @types/jest jest ts-jest"
```

**Why cmd /c?** - Bypasses PowerShell execution policy for npm scripts

---

## Configuration

### Step 1: Create Session Configuration

```powershell
# Copy template to create config file
Copy-Item config\sessions.json.template config\sessions.json
```

### Step 2: Edit Session Configuration

Open `config\sessions.json` in your editor and update:

```json
{
  "sessions": [
    {
      "name": "system_Name",
      "displayName": "IBM i Test System",
      "sessionFile": "C:\\Users\\ssingh3\\OneDrive\\Documents\\IBM\\iAccessClient\\Emulator\\system_Name.hod",
      "defaultUsername": "user_id_pwd",
      "defaultPassword": "user_id_pwd",
      "autoLogin": true,
      "timing": {
        "launchDelay": 4000,
        "windowFocusDelay": 1000,
        "keystrokeDelay": 500,
        "loginDelay": 2000
      }
    }
  ],
  "defaultSession": "system_Name"
}
```

**Important Configuration Parameters:**

- **sessionFile**: Full path to your .hod file
  - Find it: Open ACS → Right-click session → Properties → See file location
  - Use double backslashes: `C:\\Path\\To\\File.hod`

- **defaultUsername**: Your IBM i username
- **defaultPassword**: Your IBM i password
- **autoLogin**: Set to `true` for automatic login

- **timing**: Adjust if needed
  - `launchDelay`: Wait time after launching (ms)
  - `windowFocusDelay`: Wait before focusing window (ms)
  - `keystrokeDelay`: Delay between keystrokes (ms)
  - `loginDelay`: Wait after login attempt (ms)

### Step 3: Verify Configuration

```powershell
# Check if session file exists
Test-Path "C:\Users\ssingh3\OneDrive\Documents\IBM\iAccessClient\Emulator\system_Name.hod"
```

Should return: `True`

---

## Building the Project

### Compile TypeScript to JavaScript

```powershell
npm run build
```

**Or manually:**
```powershell
tsc
```

**Expected output:**
- Creates `dist/` folder
- Compiles all `.ts` files to `.js`
- No errors

**Verify build:**
```powershell
Test-Path dist\index.js
```

Should return: `True`

---

## Running the Server

### Method 1: Using npm start

```powershell
npm start
```

### Method 2: Direct execution

```powershell
node dist\index.js
```

### Expected Output

```
[INFO] IBM i MCP Server starting...
[INFO] Loaded configuration from config/sessions.json
[INFO] Registered 7 tools
[INFO] Server ready and listening on stdio
```

### What This Means

- ✅ Server is running
- ✅ Configuration loaded successfully
- ✅ All 7 MCP tools registered
- ✅ Waiting for MCP client (like Claude Desktop) to connect

**Note:** The server runs in the foreground. Keep this terminal open.

---

## Testing

### Run All Tests

```powershell
npm test
```

### Run Specific Test Suites

```powershell
# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# Performance tests
npm run test:performance

# Error scenario tests
npm run test:errors

# With coverage report
npm run test:coverage
```

### Expected Test Results

```
Test Suites: 10 passed, 10 total
Tests:       88 passed, 88 total
Snapshots:   0 total
Time:        15.234 s
```

### Manual Testing

Test individual components:

```powershell
# Test session launch
node dist\tests\verify-screen-reading.js

# Test integration
node dist\tests\integration-test.js
```

---

## Using with Claude Desktop

### Step 1: Locate Claude Desktop Config

```powershell
# Open config directory
explorer $env:APPDATA\Claude
```

### Step 2: Edit claude_desktop_config.json

Create or edit: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "ibmi-mcp-server": {
      "command": "node",
      "args": [
        "c:/Users/ssingh3/OneDrive/IBMbob/dist/index.js"
      ],
      "env": {
        "LOG_LEVEL": "INFO"
      }
    }
  }
}
```

**Important:**
- Use forward slashes `/` in the path
- Use absolute path to `dist/index.js`
- Restart Claude Desktop after saving

### Step 3: Verify in Claude Desktop

1. Restart Claude Desktop
2. Look for MCP server indicator
3. Try a command: "show me active jobs"

### Available Natural Language Commands

Once connected, you can use:

**System Status:**
- "check system status"
- "how is the system performing"
- "show system health"

**Job Management:**
- "show me active jobs"
- "find jobs for user QSECOFR"
- "what jobs is user_id_pwd running"

**Error Checking:**
- "display error messages"
- "show recent errors"
- "check for problems"

**Workflows:**
- "run system health check"
- "system is running slow"
- "check disk space"

---

## Troubleshooting

### Issue: Session Won't Launch

**Symptoms:**
- Error: "Failed to launch session"
- ACS window doesn't open

**Solutions:**

1. **Verify session file path:**
   ```powershell
   Test-Path "C:\Path\To\Your\Session.hod"
   ```

2. **Test manual launch:**
   - Double-click the .hod file
   - Should open ACS session

3. **Check ACS installation:**
   ```powershell
   Get-Process | Where-Object {$_.Name -like "*java*"}
   ```

4. **Increase launch delay:**
   - Edit `config/sessions.json`
   - Increase `launchDelay` to 6000 (6 seconds)

### Issue: Screen Reading Not Working

**Symptoms:**
- Screen content is empty
- OCR returns gibberish

**Solutions:**

1. **Ensure window is visible:**
   - ACS window must not be minimized
   - Must be on screen (not off-screen)

2. **Test screen capture:**
   ```powershell
   node dist\tests\verify-screen-reading.js
   ```

3. **Check Tesseract:**
   - Should be installed via npm
   - Check: `node_modules\tesseract.js`

### Issue: PowerShell Execution Policy

**Symptoms:**
- "cannot be loaded because running scripts is disabled"

**Solution:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Issue: Login Fails

**Symptoms:**
- Session launches but doesn't login
- Stuck at login screen

**Solutions:**

1. **Verify credentials:**
   - Check username/password in `config/sessions.json`
   - Test manual login with same credentials

2. **Increase login delay:**
   - Edit `config/sessions.json`
   - Increase `loginDelay` to 3000 (3 seconds)

3. **Check autoLogin:**
   - Ensure `autoLogin: true` in config

### Issue: Build Errors

**Symptoms:**
- TypeScript compilation fails
- Missing dependencies

**Solutions:**

1. **Clean and rebuild:**
   ```powershell
   Remove-Item -Recurse -Force dist
   Remove-Item -Recurse -Force node_modules
   npm install
   npm run build
   ```

2. **Check TypeScript version:**
   ```powershell
   npx tsc --version
   ```

### Issue: Connection Errors

**Symptoms:**
- "Cannot connect to IBM i"
- Network timeout

**Solutions:**

1. **Test network connectivity:**
   ```powershell
   Test-NetConnection -ComputerName your-ibmi-host -Port 23
   ```

2. **Verify IBM i is accessible:**
   - Try manual connection via ACS
   - Check VPN if required

### Enable Debug Logging

For detailed troubleshooting:

```powershell
$env:LOG_LEVEL="DEBUG"
npm start
```

This will show:
- Detailed execution steps
- PowerShell command output
- Screen reading results
- Error stack traces

---

## Next Steps

### 1. Customize for Your Environment

**Add more sessions:**
- Edit `config/sessions.json`
- Add additional session objects
- Each can have different credentials

**Adjust timing:**
- If operations are too fast/slow
- Modify timing values in config

### 2. Extend Functionality

**Add new command mappings:**
- Edit `src/ai/command-mapper.ts`
- Add your custom phrases

**Create new workflows:**
- Edit `src/ai/workflow-engine.ts`
- Define multi-step operations

**Add help topics:**
- Edit `src/ai/help-system.ts`
- Document your custom commands

### 3. Learn More

**Documentation:**
- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) - Complete user guide
- [`docs/DEVELOPER_GUIDE.md`](docs/DEVELOPER_GUIDE.md) - Technical details
- [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) - API documentation
- [`docs/SECURITY_CHECKLIST.md`](docs/SECURITY_CHECKLIST.md) - Security review

**Test Files:**
- [`tests/manual-test.md`](tests/manual-test.md) - Manual testing procedures
- [`tests/integration-test.ts`](tests/integration-test.ts) - Integration tests

### 4. Production Deployment

**Security considerations:**
- Don't commit `config/sessions.json` (contains passwords)
- Use environment variables for sensitive data
- Review `docs/SECURITY_CHECKLIST.md`

**Performance optimization:**
- Monitor with enhanced logger
- Check performance benchmarks
- Adjust timing for your network

**Monitoring:**
- Enable logging to file
- Set up error alerts
- Track session uptime

---

## Quick Reference Commands

```powershell
# Setup
npm install
npm run build

# Run
npm start

# Test
npm test
npm run test:coverage

# Debug
$env:LOG_LEVEL="DEBUG"
npm start

# Clean
Remove-Item -Recurse -Force dist
Remove-Item -Recurse -Force node_modules
```

---

## Support

**Project Documentation:**
- User Guide: `docs/USER_GUIDE.md`
- Developer Guide: `docs/DEVELOPER_GUIDE.md`
- API Reference: `docs/API_REFERENCE.md`

**Configuration Files:**
- Sessions: `config/sessions.json`
- AI Features: `config/ai-config.json`
- Rules: `config/rules.json`
- Skills: `config/skills.json`

**Test Results:**
- Phase 2: `PHASE2_COMPLETION_SUMMARY.md`
- Phase 3: `PHASE3_COMPLETION_SUMMARY.md`
- Phase 4: `PHASE4_COMPLETION_SUMMARY.md`
- Phase 5: `PHASE5_COMPLETION_SUMMARY.md`
- Phase 6: `PHASE6_COMPLETION_SUMMARY.md`

---

## Success Checklist

- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install`)
- [ ] Test dependencies installed
- [ ] `config/sessions.json` created and configured
- [ ] Session file path verified
- [ ] Project builds successfully (`npm run build`)
- [ ] Tests pass (`npm test`)
- [ ] Server starts without errors (`npm start`)
- [ ] Claude Desktop configured (optional)
- [ ] Can execute basic commands

**You're ready to use the IBM i MCP Server!** 🎉