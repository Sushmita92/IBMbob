# IBM i MCP Server Project Plan

## Project Overview

Create an MCP (Model Context Protocol) server that enables AI-powered interaction with IBM i Power Systems through the 5250 green screen terminal. Users can issue natural language commands via chat, and the AI will automate IBM i operations while displaying the live green screen for full transparency and control.

---

## Project Goals

1. **Enable Natural Language IBM i Control**: Allow users to interact with IBM i using conversational commands
2. **Maintain Visual Transparency**: Keep the 5250 green screen visible at all times
3. **Preserve User Control**: Allow users to take manual control whenever needed
4. **Automate Common Tasks**: Streamline repetitive IBM i operations
5. **Ensure Safety**: Prevent accidental destructive operations

---

## Technical Architecture

```mermaid
graph TB
    A[User Chat Interface] -->|Natural Language| B[MCP Server]
    B -->|MCP Protocol| C[AI Assistant]
    C -->|Tool Calls| B
    B -->|PowerShell Commands| D[Windows Automation Layer]
    D -->|Launch & Control| E[IBM i ACS 5250 Emulator]
    E -->|TN5250 Protocol| F[IBM i Power System]
    D -->|Screen Capture| G[Screen Reader/OCR]
    G -->|Parsed Content| B
    E -->|Visual Display| H[User Sees Green Screen]
    H -->|Manual Control| E
    
    style B fill:#4CAF50
    style E fill:#2196F3
    style F fill:#FF9800
```

---

## Project Configuration

### Environment Details

**IBM i Session:**
- Session Name: `ICTST75G`
- Session File: `C:\Users\ssingh3\OneDrive - Rocket Software, Inc\Documents\IBM\iAccessClient\Emulator\ICTST75G.hod`
- Default Credentials: `ICAUTO/ICAUTO`

**ACS Installation:**
- Executable: `C:\Users\Public\IBM\ClientSolutions\Start_Programs\Windows_x86-64\acslaunch_win-64.exe`
- Launch Method: Direct .hod file opening via Windows file association

**Development Environment:**
- Platform: Windows 11
- Shell: PowerShell
- Runtime: Node.js (for MCP server)
- Workspace: `c:\Users\ssingh3\OneDrive - Rocket Software, Inc\IBMbob`

---

## Project Rules

### 1. Session Management Rules
- Always use session file: `ICTST75G.hod`
- Default credentials: `ICAUTO/ICAUTO`
- Always activate ACS window before sending keystrokes
- Wait 4 seconds after launching ACS before interaction
- Use 500-800ms delays between keystrokes for reliability

### 2. File Path Rules
- ACS Executable: `C:\Users\Public\IBM\ClientSolutions\Start_Programs\Windows_x86-64\acslaunch_win-64.exe`
- Session Files Directory: `C:\Users\ssingh3\OneDrive - Rocket Software, Inc\Documents\IBM\iAccessClient\Emulator\`
- Launch method: Direct .hod file opening (simplest and most reliable)

### 3. Window Control Rules
- Always find ACS window by process name (`javaw`/`acslaunch`) or window title
- Use `SetForegroundWindow()` API before sending keys
- Verify window activation (check return value) before proceeding
- Handle multiple ACS sessions gracefully
- Never minimize or hide the ACS window

### 4. Error Handling Rules
- Check for ACS error dialogs (`MSGCLS*` errors)
- Verify login success before proceeding with operations
- Timeout after 30 seconds if no response
- Log all automation steps for debugging
- Parse IBM i error messages from line 24

### 5. User Visibility Rules
- User MUST see the green screen at all times
- Never hide or minimize ACS window during automation
- Provide real-time feedback on actions being performed
- Allow user to take manual control at any time
- Explain each action before executing

### 6. Safety Rules

**Never execute without confirmation:**
- `DLTF` (Delete File)
- `CLRPFM` (Clear Physical File)
- `DLTLIB` (Delete Library)
- `ENDSYS` (End System)
- Any command with `*ALL` parameter

**Always warn before:**
- Changing system values
- Ending jobs
- Deleting objects
- Modifying production data
- Operations on production libraries

---

## Required Skills

### Skill 1: IBM i 5250 Navigation
**Description:** Navigate IBM i menus and screens effectively

**Capabilities:**
- Recognize common IBM i screens (sign-on, main menu, command line)
- Navigate menu options (type option number + Enter)
- Use function keys appropriately:
  - `F3` = Exit
  - `F4` = Prompt
  - `F5` = Refresh
  - `F12` = Cancel
  - `F21` = Command line
- Execute CL commands from command line
- Handle error messages displayed on line 24
- Navigate between fields using Tab/Enter

### Skill 2: Screen Reading & Parsing
**Description:** Read and understand 5250 screen content

**Capabilities:**
- Capture screen text via OCR or screen scraping
- Identify field positions (row/column coordinates)
- Detect cursor position
- Parse screen headers and titles
- Extract data from lists and tables
- Recognize input fields vs display-only fields
- Identify protected vs unprotected areas
- Read message line (typically line 24)

### Skill 3: Keystroke Automation
**Description:** Send keyboard input to ACS window programmatically

**Capabilities:**
- Type text (commands, data entry)
- Send function keys (F1-F24)
- Send special keys (Enter, Tab, Backspace, Esc, PageUp, PageDown)
- Handle field-to-field navigation
- Clear fields before typing new content
- Handle DBCS/special characters
- Send key combinations (Shift+F keys)

### Skill 4: Session Lifecycle Management
**Description:** Manage ACS session lifecycle from launch to close

**Capabilities:**
- Launch ACS with specific session file
- Perform automated login with credentials
- Detect session disconnection
- Reconnect automatically if needed
- Gracefully close sessions
- Handle multiple concurrent sessions
- Manage session timeouts

### Skill 5: IBM i Command Knowledge
**Description:** Know and execute common IBM i CL commands

**Common Commands:**
- `WRKACTJOB` - Work with active jobs
- `WRKSYSSTS` - Work with system status
- `WRKJOB` - Work with specific job
- `DSPMSG` - Display messages
- `DSPLIBL` - Display library list
- `WRKOBJ` - Work with objects
- `WRKSPLF` - Work with spooled files
- `GO MENU` - Navigate to specific menus
- `WRKSBMJOB` - Work with submitted jobs
- `DSPJOBLOG` - Display job log

### Skill 6: Context Understanding
**Description:** Understand user intent and IBM i context

**Capabilities:**
- Interpret natural language requests
- Map requests to appropriate IBM i operations
- Understand IBM i terminology (jobs, libraries, objects, spools)
- Provide helpful suggestions based on context
- Explain what actions will be taken before executing
- Warn about potentially destructive operations
- Offer alternatives when appropriate

### Skill 7: Error Recovery
**Description:** Handle and recover from errors gracefully

**Capabilities:**
- Detect IBM i error messages (CPF, MCH, SQL codes)
- Parse error codes and descriptions
- Suggest corrective actions
- Retry failed operations with backoff
- Escalate to user when automated recovery fails
- Log errors for analysis and debugging
- Recognize common error patterns

---

## MCP Server Tool Definitions

### Tool 1: `launch_ibmi_session`
**Description:** Launch IBM i ACS 5250 session and optionally perform login

**Parameters:**
```typescript
{
  session_name: string;      // Default: "ICTST75G"
  auto_login: boolean;       // Default: true
  username?: string;         // Default: "ICAUTO"
  password?: string;         // Default: "ICAUTO"
}
```

**Returns:**
```typescript
{
  success: boolean;
  window_handle: number;
  message: string;
}
```

### Tool 2: `send_keys`
**Description:** Send keystrokes to active ACS window

**Parameters:**
```typescript
{
  text?: string;                    // Text to type
  special_keys?: string[];          // ["ENTER", "TAB", "F3", etc.]
  delay_ms?: number;                // Delay between keys (default: 500)
}
```

**Returns:**
```typescript
{
  success: boolean;
  keys_sent: string[];
  message: string;
}
```

### Tool 3: `read_screen`
**Description:** Capture and parse current 5250 screen content

**Parameters:**
```typescript
{
  include_screenshot?: boolean;     // Include base64 screenshot
  parse_fields?: boolean;           // Parse field positions
}
```

**Returns:**
```typescript
{
  title: string;
  content: string;                  // Full screen text
  cursor_position: {row: number, col: number};
  message_line: string;             // Line 24 content
  fields?: Array<{row: number, col: number, length: number, value: string}>;
  screenshot?: string;              // Base64 encoded
}
```

### Tool 4: `execute_command`
**Description:** Execute IBM i CL command

**Parameters:**
```typescript
{
  command: string;                  // CL command to execute
  wait_for_completion?: boolean;    // Wait for command to complete
  timeout_seconds?: number;         // Timeout (default: 30)
}
```

**Returns:**
```typescript
{
  success: boolean;
  output: string;                   // Screen content after execution
  error_message?: string;
  execution_time_ms: number;
}
```

### Tool 5: `navigate_menu`
**Description:** Navigate IBM i menu system

**Parameters:**
```typescript
{
  menu_path: string[];              // ["MAIN", "PROGRAM", "COMPILE"]
  option_numbers?: string[];        // Menu option numbers to select
}
```

**Returns:**
```typescript
{
  success: boolean;
  current_screen: string;
  path_taken: string[];
  message: string;
}
```

### Tool 6: `fill_screen_fields`
**Description:** Fill multiple fields on current screen

**Parameters:**
```typescript
{
  fields: Array<{
    row: number;
    col: number;
    value: string;
  }>;
  submit?: boolean;                 // Press Enter after filling
}
```

**Returns:**
```typescript
{
  success: boolean;
  fields_filled: number;
  message: string;
}
```

### Tool 7: `get_session_status`
**Description:** Get current session status and information

**Parameters:** None

**Returns:**
```typescript
{
  is_connected: boolean;
  session_name: string;
  current_user: string;
  current_screen: string;
  uptime_seconds: number;
}
```

---

## Prompt Processing Rules

### Natural Language Mapping

| User Says | Action | Tool(s) Used |
|-----------|--------|--------------|
| "Show me active jobs" | Execute `WRKACTJOB` | `execute_command` |
| "Check system status" | Execute `WRKSYSSTS` | `execute_command` |
| "Go to main menu" | Navigate to MAIN | `navigate_menu` |
| "Run command X" | Execute command X | `execute_command` |
| "What's on the screen?" | Read and describe screen | `read_screen` |
| "Press F3" | Send F3 key | `send_keys` |
| "Type X in field Y" | Navigate and type | `send_keys` |
| "Login to IBM i" | Launch and login | `launch_ibmi_session` |
| "Show me job logs" | Execute `DSPJOBLOG` | `execute_command` |
| "List libraries" | Execute `DSPLIBL` | `execute_command` |

### Response Pattern

**Always follow this pattern:**

1. **Acknowledge**: Confirm understanding of request
2. **Explain**: Describe what action will be taken
3. **Execute**: Perform the action using appropriate tools
4. **Report**: Share the result with the user
5. **Offer**: Ask if user needs additional help

**Example:**
```
User: "Show me active jobs"

AI Response:
1. "I'll display the active jobs on the system."
2. "Executing command: WRKACTJOB"
3. [Executes execute_command tool]
4. "The Work with Active Jobs screen is now displayed. I can see X active jobs."
5. "Would you like me to filter by a specific user or subsystem?"
```

---

## Implementation Phases

### Phase 1: Foundation (Week 1)
**Goal:** Establish basic connectivity and control

**Tasks:**
- [ ] Set up Node.js MCP server project structure
- [ ] Implement PowerShell automation layer
- [ ] Create `launch_ibmi_session` tool
- [ ] Create `send_keys` tool with window focus management
- [ ] Test automated login sequence
- [ ] Implement basic error handling

**Deliverables:**
- Working MCP server that can launch ACS
- Automated login capability
- Basic keystroke sending

### Phase 2: Screen Reading (Week 2)
**Goal:** Enable screen content capture and parsing

**Tasks:**
- [ ] Implement screen capture mechanism (screenshot)
- [ ] Integrate OCR library (Tesseract.js or similar)
- [ ] Create `read_screen` tool
- [ ] Implement screen content parsing
- [ ] Detect cursor position
- [ ] Parse message line (line 24)
- [ ] Test with various IBM i screens

**Deliverables:**
- Screen reading capability
- Text extraction from 5250 screens
- Field position detection

### Phase 3: Command Execution (Week 3)
**Goal:** Execute IBM i commands and navigate menus

**Tasks:**
- [ ] Create `execute_command` tool
- [ ] Implement command line access (F21)
- [ ] Create `navigate_menu` tool
- [ ] Implement menu navigation logic
- [ ] Add command completion detection
- [ ] Handle command errors
- [ ] Test with common CL commands

**Deliverables:**
- Command execution capability
- Menu navigation
- Error detection and reporting

### Phase 4: Advanced Features (Week 4)
**Goal:** Add sophisticated automation capabilities

**Tasks:**
- [ ] Create `fill_screen_fields` tool
- [ ] Implement field detection and navigation
- [ ] Add `get_session_status` tool
- [ ] Implement session monitoring
- [ ] Add reconnection logic
- [ ] Create command history tracking
- [ ] Implement safety checks for destructive commands

**Deliverables:**
- Form filling capability
- Session management
- Safety mechanisms

### Phase 5: AI Integration (Week 5)
**Goal:** Integrate with AI assistant and refine UX

**Tasks:**
- [ ] Implement natural language command mapping
- [ ] Create context-aware responses
- [ ] Add command suggestions
- [ ] Implement multi-step workflows
- [ ] Add confirmation prompts for dangerous operations
- [ ] Create help system
- [ ] Test end-to-end scenarios

**Deliverables:**
- Full AI integration
- Natural language processing
- Context-aware assistance

### Phase 6: Testing & Documentation (Week 6)
**Goal:** Ensure reliability and create documentation

**Tasks:**
- [ ] Comprehensive testing of all tools
- [ ] Error scenario testing
- [ ] Performance optimization
- [ ] Create user documentation
- [ ] Create developer documentation
- [ ] Add logging and debugging features
- [ ] Security review

**Deliverables:**
- Tested and stable MCP server
- Complete documentation
- Deployment guide

---

## Technology Stack

### Core Components

**MCP Server:**
- **Runtime:** Node.js 18+
- **Framework:** `@modelcontextprotocol/sdk`
- **Language:** TypeScript

**Windows Automation:**
- **Shell:** PowerShell 7+
- **APIs:** Windows User32 API (SetForegroundWindow, SendKeys)
- **Libraries:** 
  - `node-windows` - Windows integration
  - `robotjs` or `nut-js` - Keyboard/mouse automation
  - `node-pty` - Terminal emulation

**Screen Reading:**
- **OCR:** Tesseract.js or Windows OCR API
- **Screen Capture:** `screenshot-desktop` or `node-screenshots`
- **Image Processing:** `sharp` or `jimp`

**IBM i Integration:**
- **Protocol:** TN5250 (via ACS)
- **Session Management:** Windows process management
- **Alternative APIs:** XMLSERVICE, ODBC (future enhancement)

### Development Tools

- **IDE:** Visual Studio Code
- **Version Control:** Git
- **Package Manager:** npm
- **Testing:** Jest
- **Linting:** ESLint
- **Formatting:** Prettier

---

## Project Structure

```
ibmi-mcp-server/
├── src/
│   ├── server.ts                 # Main MCP server
│   ├── tools/
│   │   ├── launch-session.ts     # Launch ACS tool
│   │   ├── send-keys.ts          # Keystroke automation
│   │   ├── read-screen.ts        # Screen capture/OCR
│   │   ├── execute-command.ts    # Command execution
│   │   ├── navigate-menu.ts      # Menu navigation
│   │   ├── fill-fields.ts        # Form filling
│   │   └── session-status.ts     # Status monitoring
│   ├── automation/
│   │   ├── window-manager.ts     # Window focus control
│   │   ├── keyboard.ts           # Keyboard input
│   │   └── screen-reader.ts      # Screen parsing
│   ├── ibmi/
│   │   ├── commands.ts           # IBM i command definitions
│   │   ├── screens.ts            # Screen definitions
│   │   └── navigation.ts         # Navigation logic
│   ├── utils/
│   │   ├── logger.ts             # Logging utility
│   │   ├── config.ts             # Configuration
│   │   └── safety.ts             # Safety checks
│   └── types/
│       └── index.ts              # TypeScript types
├── config/
│   ├── sessions.json             # Session configurations
│   ├── commands.json             # Command mappings
│   └── screens.json              # Screen definitions
├── scripts/
│   ├── launch-acs.ps1            # PowerShell launch script
│   └── test-automation.ps1       # Test script
├── tests/
│   ├── tools/                    # Tool tests
│   ├── automation/               # Automation tests
│   └── integration/              # Integration tests
├── docs/
│   ├── user-guide.md             # User documentation
│   ├── developer-guide.md        # Developer documentation
│   └── api-reference.md          # API documentation
├── package.json
├── tsconfig.json
├── .eslintrc.js
└── README.md
```

---

## Success Criteria

### Functional Requirements
- ✅ Launch IBM i ACS sessions programmatically
- ✅ Perform automated login
- ✅ Send keystrokes to 5250 screen
- ✅ Read and parse screen content
- ✅ Execute CL commands
- ✅ Navigate menu systems
- ✅ Fill form fields
- ✅ Handle errors gracefully

### Non-Functional Requirements
- **Performance:** Screen reading < 2 seconds
- **Reliability:** 99% success rate for basic operations
- **Safety:** Zero accidental destructive operations
- **Usability:** Natural language understanding
- **Visibility:** User always sees green screen
- **Control:** User can intervene at any time

### User Experience Goals
- Users can interact with IBM i using natural language
- All operations are transparent and visible
- Users maintain full control over the system
- Errors are clearly explained with suggested fixes
- Common tasks are significantly faster than manual operation

---

## Risk Management

### Technical Risks

**Risk 1: Screen Reading Accuracy**
- **Impact:** High
- **Probability:** Medium
- **Mitigation:** Use multiple OCR engines, implement fallback to position-based parsing

**Risk 2: Window Focus Issues**
- **Impact:** High
- **Probability:** Medium
- **Mitigation:** Robust window detection, retry logic, user notification

**Risk 3: Timing/Synchronization**
- **Impact:** Medium
- **Probability:** High
- **Mitigation:** Configurable delays, screen change detection, timeout handling

**Risk 4: ACS Version Compatibility**
- **Impact:** Medium
- **Probability:** Low
- **Mitigation:** Test with multiple ACS versions, document requirements

### Operational Risks

**Risk 5: Accidental Destructive Operations**
- **Impact:** Critical
- **Probability:** Low
- **Mitigation:** Confirmation prompts, command whitelist, safety checks

**Risk 6: Session Disconnection**
- **Impact:** Medium
- **Probability:** Medium
- **Mitigation:** Auto-reconnect, session monitoring, graceful degradation

**Risk 7: Performance Degradation**
- **Impact:** Low
- **Probability:** Medium
- **Mitigation:** Optimize screen reading, cache parsed screens, async operations

---

## Future Enhancements

### Phase 2 Features (Post-MVP)
- Multiple concurrent session support
- Session recording and playback
- Macro recording and execution
- Integration with XMLSERVICE for direct API access
- ODBC integration for database queries
- Web-based UI for remote access
- Mobile app support
- Voice command integration

### Advanced Capabilities
- Machine learning for screen recognition
- Predictive command suggestions
- Automated workflow creation
- Integration with other IBM i tools
- Custom plugin system
- Multi-user collaboration
- Audit logging and compliance reporting

---

## Conclusion

This project will create a powerful bridge between modern AI assistants and legacy IBM i systems, enabling natural language interaction while maintaining full transparency and user control. By following this plan and adhering to the defined rules and skills, we will deliver a safe, reliable, and user-friendly MCP server for IBM i automation.

**Next Steps:**
1. Review and approve this plan
2. Set up development environment
3. Begin Phase 1 implementation
4. Establish regular progress reviews

---

**Document Version:** 1.0  
**Last Updated:** 2026-05-02  
**Project Status:** Planning Phase  
**Target Completion:** 6 weeks from project start