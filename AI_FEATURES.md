# IBM i MCP Server - AI Features Documentation

## Overview

Phase 5 introduces comprehensive AI features to the IBM i MCP Server, enhancing the user experience with natural language processing, intelligent suggestions, multi-step workflows, and context-aware responses.

## AI Features

### 1. Natural Language Command Mapping

**Module:** `src/ai/command-mapper.ts`

Maps natural language phrases to IBM i commands with confidence scoring.

**Examples:**
```
"show me active jobs" → WRKACTJOB (95% confidence)
"check system status" → WRKSYSSTS (95% confidence)
"display messages" → DSPMSG (90% confidence)
"list libraries" → DSPLIBL (90% confidence)
```

**Key Functions:**
- `mapNaturalLanguageToCommand(userInput)` - Maps input to command
- `getSuggestionsForInput(partialInput)` - Get suggestions for partial input
- `isCommandSafe(command)` - Check if command is safe
- `extractParameters(userInput, command)` - Extract parameters from input

**Pattern Matching:**
- System performance: `/system.*(slow|performance|speed|cpu)/i`
- Job queries: `/(find|search|show).*(job|jobs).*user/i`
- Error checking: `/(error|problem|issue|fail).*(message|log)/i`
- Library operations: `/(show|display|list).*(librar|lib)/i`

### 2. Context-Aware Response Formatting

**Module:** `src/ai/response-formatter.ts`

Formats screen content into human-readable responses with insights and analysis.

**Supported Commands:**
- **WRKACTJOB** - Parses job list, counts by subsystem and user
- **WRKSYSSTS** - Extracts CPU, disk usage, generates health warnings
- **DSPMSG** - Categorizes errors and warnings
- **DSPLIBL** - Lists libraries in order
- **WRKJOB** - Formats job details
- **WRKSPLF** - Counts spooled files

**Example Output:**
```
📊 **Active Jobs Summary**

Total Active Jobs: **127**

**Jobs by Subsystem:**
  • QINTER: 45 jobs
  • QBATCH: 32 jobs
  • QSYSWRK: 50 jobs

💡 **Insights:**
System load is moderate with a normal number of active jobs.
```

### 3. Command Suggestion Engine

**Module:** `src/ai/suggestion-engine.ts`

Suggests next logical commands based on current screen and context.

**Suggestion Rules:**
- After WRKACTJOB → Suggest WRKJOB, ENDJOB, WRKSYSSTS
- After WRKSYSSTS → Suggest WRKACTJOB, WRKDSKSTS, DSPMSG
- After DSPMSG → Suggest DSPJOBLOG, WRKACTJOB, WRKSYSSTS
- After DSPLIBL → Suggest WRKOBJ, ADDLIBLE, RMVLIBLE

**Context Patterns:**
- Error detected → Suggest DSPMSG, DSPJOBLOG, WRKPRB
- High CPU → Suggest WRKSYSSTS, WRKACTJOB, WRKSYSACT
- Disk issues → Suggest WRKDSKSTS, WRKSYSSTS

**Example:**
```
💡 **Suggested Next Steps:**
  1. **WRKJOB** - View details of a specific job
  2. **ENDJOB** - End a job if needed
  3. **WRKSYSSTS** - Check overall system status
```

### 4. Multi-Step Workflow Engine

**Module:** `src/ai/workflow-engine.ts`

Executes complex multi-step workflows for common scenarios.

**Predefined Workflows:**

#### System Health Check
```typescript
Steps:
1. Execute WRKSYSSTS
2. Read system status screen
3. Analyze system metrics
4. Execute WRKACTJOB
5. Read active jobs screen
6. Analyze job distribution
7. Execute DSPMSG (optional)
```

#### Performance Analysis
```typescript
Steps:
1. Check system status (WRKSYSSTS)
2. Analyze performance metrics
3. Check active jobs if high CPU (WRKACTJOB)
4. Identify resource-intensive jobs
```

#### Find Jobs by User
```typescript
Steps:
1. Display active jobs (WRKACTJOB)
2. Read job list
3. Filter jobs for specified user
4. Format filtered job list
```

#### Check Error Messages
```typescript
Steps:
1. Display messages (DSPMSG)
2. Read message list
3. Parse and categorize errors
4. Generate error summary
```

**Usage:**
```typescript
const result = await workflowEngine.executeWorkflow(
  'system_health_check',
  { /* parameters */ },
  toolExecutor
);
```

### 5. Interactive Confirmation System

**Module:** `src/ibmi/safety-checker.ts` (enhanced)

Provides structured confirmation requests for dangerous operations.

**New Functions:**
- `requestConfirmation(command, impact)` - Request user confirmation
- `generateConfirmationMessage(command)` - Generate user-friendly prompt
- `getSafetyInfo(command)` - Get comprehensive safety details
- `formatSafetyReport(command)` - Format safety report for display

**Risk Levels:**
- **Low** - Read-only commands (DSP*, WRK*)
- **Medium** - Commands requiring confirmation
- **High** - Commands affecting production
- **Critical** - Destructive commands (DLT*, CLR*, ENDSYS)

**Example Confirmation:**
```
⚠️ **WARNING**: `DLTF FILE(MYFILE)` is a **DESTRUCTIVE** operation 
that will permanently delete data.

**Impact**: Command is marked as destructive and cannot be executed 
without explicit user approval

**Warnings**:
  • Command may modify or delete data

❗ **This operation cannot be undone.**

Please confirm you want to proceed by explicitly approving this command.
```

### 6. Help System

**Module:** `src/ai/help-system.ts`

Provides comprehensive help and guidance for IBM i operations.

**Help Topics:**
- system_status - Checking system status
- active_jobs - Viewing active jobs
- disk_space - Checking disk space
- messages - Viewing system messages
- libraries - Working with libraries
- job_management - Managing jobs
- spooled_files - Working with spooled files
- performance - Performance troubleshooting
- error_handling - Handling errors
- troubleshooting - General troubleshooting

**Functions:**
- `getHelp(topic)` - Get help for a topic
- `getExamples(command)` - Get command examples
- `searchHelp(query)` - Search help database
- `formatHelp(topic)` - Format help for display
- `getQuickReference(command)` - Get quick reference

**Example:**
```
📖 **Checking System Status**

Monitor system performance, CPU usage, disk space, and active jobs

**Commands:**
  • `WRKSYSSTS`
  • `WRKSYSACT`
  • `WRKDSKSTS`

**Examples:**
  • View overall system status
    `WRKSYSSTS`
  • View detailed system activity
    `WRKSYSACT`

**Tips:**
  💡 Check WRKSYSSTS regularly to monitor system health
  💡 High CPU usage (>80%) may indicate performance issues
```

### 7. End-to-End Scenario Handler

**Module:** `src/ai/scenario-handler.ts`

Handles complete user scenarios from natural language to execution.

**Scenario Patterns:**

#### System Performance
```
"system is slow" → performance_analysis workflow
"check performance" → performance_analysis workflow
```

#### System Health
```
"system health check" → system_health_check workflow
"how is the system" → system_health_check workflow
```

#### Job Management
```
"find jobs for user" → find_jobs_by_user workflow
"what jobs are running" → WRKACTJOB command
```

#### Error Checking
```
"error messages" → check_error_messages workflow
"recent errors" → check_error_messages workflow
```

**Usage:**
```typescript
const result = await scenarioHandler.handleScenario(
  "system is running slow",
  context,
  toolExecutor
);
```

### 8. AI Context Manager

**Module:** `src/ai/ai-context.ts`

Central manager for all AI features with configuration and context tracking.

**Features:**
- Load and manage AI configuration
- Process natural language input
- Format responses with AI enhancements
- Get command suggestions
- Check command safety
- Handle scenarios and workflows
- Track command history and context

**Configuration:** `config/ai-config.json`
```json
{
  "naturalLanguage": {
    "enabled": true,
    "confidenceThreshold": 0.7
  },
  "suggestions": {
    "enabled": true,
    "maxSuggestions": 5
  },
  "workflows": {
    "enabled": true,
    "maxSteps": 10
  },
  "help": {
    "enabled": true,
    "includeExamples": true
  },
  "responseFormatting": {
    "enabled": true,
    "includeInsights": true,
    "includeSuggestions": true
  }
}
```

## Integration with MCP Server

The AI features are integrated into the main MCP server through the `aiContext` singleton:

```typescript
import { aiContext } from './ai/ai-context.js';

// In main server initialization
logger.info('🤖 AI features initialized and ready');

// AI features are available for use by tools
// Example: Format response with AI enhancements
const enhancedResponse = aiContext.formatResponse(
  screenContent,
  command,
  context
);

// Example: Get suggestions
const suggestions = aiContext.getSuggestions(screenContent, lastCommand);

// Example: Check safety
const safetyReport = aiContext.checkSafety(command);
```

## Usage Examples

### Example 1: Natural Language to Command
```typescript
const mapping = aiContext.processNaturalLanguage("show me active jobs");
// Result: { command: "WRKACTJOB", confidence: 0.95, explanation: "..." }
```

### Example 2: Enhanced Response
```typescript
const response = aiContext.formatResponse(
  screenContent,
  "WRKACTJOB",
  { user: "TESTUSER" }
);
// Result: Formatted response with insights and suggestions
```

### Example 3: Get Help
```typescript
const help = aiContext.getHelp("system_status");
// Result: Formatted help with commands, examples, and tips
```

### Example 4: Execute Workflow
```typescript
const result = await aiContext.executeWorkflow(
  "system_health_check",
  {},
  toolExecutor
);
// Result: { success: true, results: [...], completedSteps: 7, totalSteps: 7 }
```

### Example 5: Handle Scenario
```typescript
const result = await aiContext.handleScenario(
  "system is running slow",
  {},
  toolExecutor
);
// Result: { success: true, response: "...", actions: [...], suggestions: [...] }
```

## Benefits

1. **Natural Language Understanding** - Users can describe what they want in plain English
2. **Intelligent Suggestions** - Context-aware suggestions guide users to next steps
3. **Automated Workflows** - Complex multi-step operations automated
4. **Enhanced Safety** - Clear warnings and confirmations for dangerous operations
5. **Better Responses** - Screen content formatted with insights and analysis
6. **Built-in Help** - Comprehensive help system with examples and tips
7. **Scenario Handling** - Complete end-to-end scenario execution

## Configuration

All AI features can be enabled/disabled through `config/ai-config.json`:

- **naturalLanguage.enabled** - Enable natural language processing
- **suggestions.enabled** - Enable command suggestions
- **workflows.enabled** - Enable multi-step workflows
- **help.enabled** - Enable help system
- **responseFormatting.enabled** - Enable enhanced response formatting
- **safety.alwaysCheckCommands** - Always check command safety
- **scenarios.enabled** - Enable scenario handling

## Future Enhancements

Potential improvements for future phases:

1. **Machine Learning** - Train models on user patterns
2. **Predictive Analysis** - Predict issues before they occur
3. **Custom Workflows** - Allow users to define custom workflows
4. **Voice Commands** - Support voice input
5. **Advanced Analytics** - Deeper analysis of system metrics
6. **Integration with Other Systems** - Connect to monitoring tools
7. **Automated Remediation** - Automatically fix common issues

## Testing

AI features can be tested through:

1. **Unit Tests** - Test individual AI modules
2. **Integration Tests** - Test AI features with MCP server
3. **Manual Testing** - Test natural language inputs and scenarios
4. **Confidence Scoring** - Verify command mapping accuracy

## Conclusion

Phase 5 AI features transform the IBM i MCP Server from a simple automation tool into an intelligent assistant that understands natural language, provides context-aware guidance, and automates complex workflows. These features make IBM i operations more accessible and efficient for both novice and experienced users.