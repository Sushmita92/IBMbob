# IBM i MCP Server

Model Context Protocol (MCP) server for automating IBM i Access Client Solutions (ACS) 5250 emulator sessions on Windows.

## Overview

This MCP server provides tools for:
- Launching IBM i ACS 5250 emulator sessions
- Automated login with credentials
- Sending keystrokes to active sessions
- **Reading and parsing 5250 screen content (Phase 2)**

## Implementation Status

### Phase 1: Foundation ✅ Complete
- ✅ Node.js MCP server structure
- ✅ PowerShell automation layer for Windows
- ✅ `launch_ibmi_session` tool
- ✅ `send_keys` tool
- ✅ Configuration management
- ✅ Error handling and logging

### Phase 2: Screen Reading ✅ Complete
- ✅ Screen capture mechanism
- ✅ OCR text extraction (Tesseract.js)
- ✅ 5250 screen parsing (24×80 format)
- ✅ `read_screen` tool
- ✅ Field detection and cursor positioning
- ✅ Performance optimization (<2s)

## Prerequisites

- Windows 10/11
- Node.js 18 or higher
- IBM i Access Client Solutions (ACS) installed
- PowerShell 5.1 or higher

## Installation

```bash
# Install dependencies
npm install

# Build the project
npm run build
```

## Configuration

Edit `config/sessions.json` to configure your IBM i sessions:

```json
{
  "sessions": [
    {
      "name": "system_Name",
      "displayName": "IBM i Test System",
      "sessionFile": "C:\\path\\to\\your\\session.hod",
      "defaultUsername": "USERNAME",
      "defaultPassword": "PASSWORD",
      "autoLogin": true
    }
  ],
  "defaultSession": "system_Name"
}
```

## Usage

### Running the Server

```bash
npm start
```

### Available Tools

#### 1. launch_ibmi_session

Launch an IBM i ACS session with optional automated login.

**Parameters:**
- `session_name` (optional): Name of the configured session
- `username` (optional): Username for login
- `password` (optional): Password for login
- `auto_login` (optional): Enable automated login

**Example:**
```json
{
  "session_name": "system_Name",
  "auto_login": true
}
```

#### 2. send_keys

Send keystrokes to an active ACS window.

**Parameters:**
- `keys` (required): Keystrokes to send
- `window_handle` (optional): Target window handle
- `delay_ms` (optional): Delay after sending keys

**Special Keys:**
- `{ENTER}` - Enter key
- `{TAB}` - Tab key
- `{F1}` through `{F24}` - Function keys
- `{UP}`, `{DOWN}`, `{LEFT}`, `{RIGHT}` - Arrow keys
- `{HOME}`, `{END}`, `{PGUP}`, `{PGDN}` - Navigation keys

**Example:**
```json
{
  "keys": "WRKACTJOB{ENTER}"
}
```

#### 3. read_screen

Capture and read the content of an IBM i ACS 5250 screen using OCR.

**Parameters:**
- `window_handle` (optional): Target window handle
- `include_screenshot` (optional): Include base64 screenshot
- `parse_fields` (optional): Parse input field positions

**Returns:**
- `title`: Screen title
- `content`: Full 24×80 screen text
- `cursor_position`: {row, col} cursor location
- `message_line`: Line 24 content (messages/errors)
- `fields`: Array of detected input fields (if requested)
- `screenshot`: Base64 encoded image (if requested)

**Example:**
```json
{
  "include_screenshot": false,
  "parse_fields": true
}
```

**Use Cases:**
- Verify screen content after navigation
- Read command output
- Detect error messages
- Identify current screen state
- Extract data from displays

## Project Structure

```
ibmi-mcp-server/
├── src/
│   ├── index.ts              # Main server entry point
│   ├── types.ts              # TypeScript type definitions
│   ├── tools/
│   │   ├── launch-session.ts # Launch session tool
│   │   ├── send-keys.ts      # Send keys tool
│   │   └── read-screen.ts    # Read screen tool (Phase 2)
│   ├── automation/
│   │   └── screen-reader.ts  # Screen capture & OCR (Phase 2)
│   └── utils/
│       ├── logger.ts         # Logging utility
│       └── powershell.ts     # PowerShell execution
├── scripts/
│   ├── launch-acs.ps1        # ACS launcher script
│   ├── send-keys.ps1         # Key sender script
│   └── capture-screen.ps1    # Screen capture script (Phase 2)
├── config/
│   └── sessions.json         # Session configurations
├── PHASE2_TESTING.md         # Phase 2 testing documentation
├── package.json
├── tsconfig.json
└── README.md
```

## Development

```bash
# Watch mode for development
npm run dev

# Build
npm run build

# Run tests
npm test
```

## Logging

Set the `LOG_LEVEL` environment variable to control logging:
- `DEBUG` - Detailed debug information
- `INFO` - General information (default)
- `WARN` - Warnings
- `ERROR` - Errors only

```bash
LOG_LEVEL=DEBUG npm start
```

## Troubleshooting

### PowerShell Execution Policy

If you encounter execution policy errors, run PowerShell as Administrator:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### ACS Window Not Found

Ensure:
1. The session file path in `config/sessions.json` is correct
2. ACS is properly installed
3. The session file opens correctly when double-clicked

### Login Not Working

Check:
1. Credentials are correct in configuration
2. Timing delays are appropriate for your system
3. ACS window is visible and not minimized

### Screen Reading Issues (Phase 2)

**OCR Accuracy:**
- OCR may occasionally misread characters
- Special symbols might not be recognized correctly
- Solution: Improve image preprocessing, use multiple passes

**Performance:**
- Screen reading takes 1-2 seconds
- OCR is the main bottleneck
- Solution: Cache Tesseract worker, optimize preprocessing

**Window Visibility:**
- ACS window must be visible (not minimized)
- Screenshot fails if window is hidden
- Solution: Restore window before capture

## Example Workflows

### Automated Login and Navigation
```javascript
// 1. Launch session
launch_ibmi_session({ session_name: "system_Name", auto_login: true })

// 2. Verify login successful
read_screen()  // Check for main menu

// 3. Navigate to command line
send_keys("5{ENTER}")

// 4. Verify command line screen
read_screen()  // Check for command prompt

// 5. Execute command
send_keys("WRKACTJOB{ENTER}")

// 6. Read command output
read_screen({ parse_fields: true })
```

### Screen Content Verification
```javascript
// Read screen and check for errors
const screen = read_screen()
if (screen.message_line.includes("Error")) {
  // Handle error
}
```

## Next Steps (Phase 3)

Future phases will add:
- Command execution and validation
- Job monitoring
- File system operations
- Advanced error handling
- Multi-step workflow automation

## License

MIT