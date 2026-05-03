# IBM i MCP Server - Connection Testing Guide

## Overview

This guide helps you test the IBM i MCP Server connection and verify it's working correctly.

## Current Status

✅ **Server is Running** - Terminal 1 shows the MCP server is active and listening for connections.

## Testing Methods

### Method 1: Automated Test Client (Recommended)

We've created a test client script that automatically tests the MCP server connection.

#### Run the Test Client

```powershell
node test-mcp-client.js
```

#### What the Test Does

1. **Starts a new MCP server instance** in test mode
2. **Initializes the connection** using MCP protocol
3. **Lists all available tools** (should show 7 tools)
4. **Tests a simple command** (session status check)
5. **Reports results** with detailed output

#### Expected Output

```
=== IBM i MCP Server Test Client ===

Starting MCP server...

📤 Sending request: initialize
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  ...
}

📥 Server Response:
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2024-11-05",
    "capabilities": { ... },
    "serverInfo": {
      "name": "ibmi-mcp-server",
      "version": "1.0.0"
    }
  }
}

✅ Initialize successful

==================================================
TEST 2: List Available Tools
==================================================

✅ Found 3 tools:
  - launch_ibmi_session: Launch IBM i ACS session with optional automated login
  - send_keys: Send keystrokes to an IBM i ACS session window
  - read_screen: Capture and read the content of an IBM i ACS 5250 screen using OCR

🎉 ALL TESTS PASSED!
```

### Method 2: Manual Testing with Existing Server

If you want to test the server running in Terminal 1:

1. **Open a new terminal** (Terminal 2)
2. **Create a test request file** `test-request.json`:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list",
  "params": {}
}
```

3. **Send the request** (this is more complex and requires stdio piping)

### Method 3: Claude Desktop Integration (Future)

When Claude Desktop is installed:

1. **Create config file**: `%APPDATA%\Claude\claude_desktop_config.json`
2. **Add server configuration**:

```json
{
  "mcpServers": {
    "ibmi-mcp-server": {
      "command": "node",
      "args": ["c:/Users/ssingh3/OneDrive/IBMbob/build/index.js"],
      "env": {
        "LOG_LEVEL": "INFO"
      }
    }
  }
}
```

3. **Restart Claude Desktop**
4. **Look for MCP indicator** in the UI
5. **Test with natural language**: "List available IBM i tools"

## Verification Checklist

After running tests, verify:

- [ ] Test client connects successfully
- [ ] Server responds to initialize request
- [ ] All 7 tools are listed
- [ ] Session status can be retrieved
- [ ] No errors in Terminal 1 logs
- [ ] Server remains stable after tests

## Troubleshooting

### Test Client Won't Start

**Problem**: `Cannot find module 'build/index.js'`

**Solution**:
```powershell
npm run build
```

### Connection Timeout

**Problem**: Test hangs or times out

**Solutions**:
1. Check Terminal 1 - is the server running?
2. Rebuild the project: `npm run build`
3. Restart the server in Terminal 1

### Server Errors in Terminal 1

**Problem**: Errors appear in server logs

**Solutions**:
1. Check the error message details
2. Verify all dependencies: `npm install`
3. Check config files in `config/` directory
4. Review `HOW_TO_RUN.md` for setup requirements

### Tools Not Listed

**Problem**: `tools/list` returns empty or incomplete list

**Solutions**:
1. Verify all tool files exist in `src/tools/`
2. Check `src/index.ts` for tool registration
3. Rebuild: `npm run build`

## What Success Looks Like

✅ **Successful Connection**:
- Test client connects without errors
- Server responds to all requests
- All 7 tools are available
- Session status returns valid data
- Terminal 1 shows connection logs

✅ **Server Logs** (Terminal 1):
```
[INFO] MCP Server initialized
[INFO] Available tools: 7
[INFO] Server ready and listening...
```

## Next Steps After Successful Testing

1. **Integration**: Connect from Claude Desktop or other MCP clients
2. **Real Testing**: Try actual IBM i operations:
   - Launch a session
   - Read screens
   - Execute commands
   - Navigate menus

3. **Production Use**: Configure for your IBM i environment
4. **Monitoring**: Watch logs for any issues

## Support

- Check `HOW_TO_RUN.md` for setup instructions
- Review `README.md` for feature documentation
- See `docs/` folder for detailed guides
- Check Terminal 1 for real-time server logs

## Quick Test Command

```powershell
# Run the automated test
node test-mcp-client.js
```

That's it! The test will verify everything automatically.