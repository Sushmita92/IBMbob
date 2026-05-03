# IBM i MCP Server - API Reference

## Table of Contents
1. [AI Context API](#ai-context-api)
2. [Command Mapper API](#command-mapper-api)
3. [Response Formatter API](#response-formatter-api)
4. [Suggestion Engine API](#suggestion-engine-api)
5. [Workflow Engine API](#workflow-engine-api)
6. [Help System API](#help-system-api)
7. [Scenario Handler API](#scenario-handler-api)
8. [MCP Tools API](#mcp-tools-api)

## AI Context API

The AI Context provides a unified interface to all AI features.

### processNaturalLanguage

Maps natural language input to IBM i commands or tools.

**Signature:**
```typescript
processNaturalLanguage(input: string): MappingResult
```

**Parameters:**
- `input` (string): Natural language input from user

**Returns:**
```typescript
{
  command?: string;        // IBM i command (e.g., "WRKACTJOB")
  tool?: string;          // MCP tool name (e.g., "execute_workflow")
  parameters?: any;       // Extracted parameters
  confidence: number;     // Confidence score (0-1)
  explanation: string;    // Human-readable explanation
}
```

**Example:**
```typescript
const result = aiContext.processNaturalLanguage('show me active jobs');
// {
//   command: 'WRKACTJOB',
//   confidence: 0.95,
//   explanation: 'Executes WRKACTJOB to display active jobs'
// }
```

**Example with Parameters:**
```typescript
const result = aiContext.processNaturalLanguage('show jobs for user QSECOFR');
// {
//   command: 'WRKACTJOB',
//   parameters: { user: 'QSECOFR' },
//   confidence: 0.92,
//   explanation: 'Displays active jobs filtered by user QSECOFR'
// }
```

### formatResponse

Formats screen content into human-readable response with insights.

**Signature:**
```typescript
formatResponse(screenContent: string, command: string): string
```

**Parameters:**
- `screenContent` (string): Raw screen content from IBM i
- `command` (string): Command that was executed

**Returns:** Formatted string with emojis and insights

**Example:**
```typescript
const screen = 'CPU utilization: 85%\nActive jobs: 234';
const response = aiContext.formatResponse(screen, 'WRKSYSSTS');
// Returns:
// 📊 System Status:
// 
// ⚠️  CPU Usage: 85% (High)
// ✅ Active Jobs: 234 (Normal)
// 
// Recommendations:
// - Investigate high CPU usage
// - Check for runaway jobs
```

### getSuggestions

Gets context-aware command suggestions.

**Signature:**
```typescript
getSuggestions(screenContent: string, lastCommand?: string): Suggestion[]
```

**Parameters:**
- `screenContent` (string): Current screen content
- `lastCommand` (string, optional): Last executed command

**Returns:**
```typescript
Array<{
  command: string;      // Suggested command
  reason: string;       // Why this is suggested
  priority: number;     // Priority (higher = more important)
}>
```

**Example:**
```typescript
const suggestions = aiContext.getSuggestions(
  'Work with Active Jobs',
  'WRKACTJOB'
);
// [
//   {
//     command: 'WRKSBS',
//     reason: 'View subsystem details for active jobs',
//     priority: 0.9
//   },
//   {
//     command: 'DSPJOBLOG',
//     reason: 'Check job logs for selected job',
//     priority: 0.8
//   }
// ]
```

### executeWorkflow

Executes a predefined workflow.

**Signature:**
```typescript
executeWorkflow(workflowName: string, parameters?: any): Promise<WorkflowResult>
```

**Parameters:**
- `workflowName` (string): Name of workflow to execute
- `parameters` (any, optional): Workflow parameters

**Returns:**
```typescript
Promise<{
  success: boolean;
  results: any[];       // Results from each step
  errors: any[];        // Any errors encountered
}>
```

**Example:**
```typescript
const result = await aiContext.executeWorkflow('system_health_check');
// {
//   success: true,
//   results: [
//     { step: 'check_cpu', result: { usage: 45.2 } },
//     { step: 'check_jobs', result: { count: 234 } },
//     { step: 'check_errors', result: { errors: [] } }
//   ],
//   errors: []
// }
```

### handleScenario

Handles a complete user scenario.

**Signature:**
```typescript
handleScenario(scenario: string, context?: any): Promise<ScenarioResult>
```

**Parameters:**
- `scenario` (string): Natural language scenario description
- `context` (any, optional): Additional context

**Returns:**
```typescript
Promise<{
  success: boolean;
  response: string;     // Human-readable response
  actions: string[];    // Actions taken
}>
```

**Example:**
```typescript
const result = await aiContext.handleScenario('system is running slow');
// {
//   success: true,
//   response: 'Analyzed system performance. CPU usage is high at 92%...',
//   actions: [
//     'Executed WRKSYSSTS',
//     'Executed WRKACTJOB',
//     'Identified 3 high-CPU jobs'
//   ]
// }
```

### getHelp

Gets help for a specific topic.

**Signature:**
```typescript
getHelp(topic: string): string
```

**Parameters:**
- `topic` (string): Help topic name

**Returns:** Formatted help text

**Example:**
```typescript
const help = aiContext.getHelp('system_status');
// Returns formatted help text with commands and examples
```

## Command Mapper API

### mapNaturalLanguageToCommand

Core function for mapping natural language to commands.

**Signature:**
```typescript
mapNaturalLanguageToCommand(input: string): MappingResult
```

**Parameters:**
- `input` (string): Natural language input

**Returns:**
```typescript
{
  command?: string;
  parameters?: Record<string, any>;
  confidence: number;
  explanation: string;
}
```

**Confidence Levels:**
- `0.9-1.0`: Exact match
- `0.7-0.9`: High confidence
- `0.5-0.7`: Medium confidence
- `0.0-0.5`: Low confidence (may need clarification)

## Response Formatter API

### formatScreenResponse

Main formatting function.

**Signature:**
```typescript
formatScreenResponse(screenContent: string, command: string): string
```

### parseActiveJobs

Parses WRKACTJOB output.

**Signature:**
```typescript
parseActiveJobs(screenContent: string): JobsResult
```

**Returns:**
```typescript
{
  totalJobs: number;
  bySubsystem: Record<string, number>;
  byUser: Record<string, number>;
  jobs: Array<{
    name: string;
    user: string;
    number: string;
    subsystem: string;
  }>;
}
```

### parseSystemStatus

Parses WRKSYSSTS output.

**Signature:**
```typescript
parseSystemStatus(screenContent: string): SystemStatus
```

**Returns:**
```typescript
{
  cpuUsage: number;
  activeJobs: number;
  diskUsage: number;
  memoryUsage?: number;
}
```

### parseDiskStatus

Parses WRKDSKSTS output.

**Signature:**
```typescript
parseDiskStatus(screenContent: string): DiskStatus
```

**Returns:**
```typescript
{
  totalSpace: number;
  usedSpace: number;
  freeSpace: number;
  percentUsed: number;
  asps: Array<{
    name: string;
    size: number;
    used: number;
    percentUsed: number;
  }>;
}
```

## Suggestion Engine API

### suggestNextCommands

Generates contextual suggestions.

**Signature:**
```typescript
suggestNextCommands(
  screenContent: string,
  lastCommand?: string
): Suggestion[]
```

**Parameters:**
- `screenContent` (string): Current screen content
- `lastCommand` (string, optional): Last executed command

**Returns:** Array of suggestions sorted by priority

**Suggestion Priority:**
- `0.9-1.0`: Highly recommended
- `0.7-0.9`: Recommended
- `0.5-0.7`: Optional
- `0.0-0.5`: Low priority

## Workflow Engine API

### WorkflowEngine Class

**Constructor:**
```typescript
new WorkflowEngine()
```

### executeWorkflow

**Signature:**
```typescript
executeWorkflow(name: string, params: any): Promise<WorkflowResult>
```

**Built-in Workflows:**

#### system_health_check
Comprehensive system health analysis.

**Parameters:** None

**Steps:**
1. Execute WRKSYSSTS
2. Execute WRKACTJOB
3. Execute DSPMSG
4. Analyze results

#### performance_analysis
Performance diagnostics.

**Parameters:** None

**Steps:**
1. Check CPU usage
2. Identify high-CPU jobs
3. Check disk I/O
4. Provide recommendations

#### find_jobs_by_user
Find jobs for specific user.

**Parameters:**
- `user` (string, required): User profile

**Steps:**
1. Execute WRKACTJOB
2. Filter by user
3. Return job details

#### disk_space_analysis
Detailed disk analysis.

**Parameters:** None

**Steps:**
1. Execute WRKDSKSTS
2. Identify large objects
3. Suggest cleanup actions

## Help System API

### HelpSystem Class

**Constructor:**
```typescript
new HelpSystem()
```

### getHelp

Get help for a topic.

**Signature:**
```typescript
getHelp(topic: string): string
```

**Available Topics:**
- `system_status`
- `job_management`
- `disk_management`
- `error_checking`
- `subsystem_management`

### getExamples

Get examples for a command.

**Signature:**
```typescript
getExamples(command: string): Example[]
```

**Returns:**
```typescript
Array<{
  description: string;
  example: string;
  command: string;
}>
```

### listTopics

List all available help topics.

**Signature:**
```typescript
listTopics(): string[]
```

### getCommandSyntax

Get command syntax help.

**Signature:**
```typescript
getCommandSyntax(command: string): string
```

### getRelatedCommands

Get related commands.

**Signature:**
```typescript
getRelatedCommands(command: string): string[]
```

### searchHelp

Search help content.

**Signature:**
```typescript
searchHelp(query: string): SearchResult[]
```

## Scenario Handler API

### ScenarioHandler Class

**Constructor:**
```typescript
new ScenarioHandler()
```

### handleScenario

Handle a complete scenario.

**Signature:**
```typescript
handleScenario(scenario: string, context?: any): Promise<ScenarioResult>
```

**Built-in Scenarios:**

#### system_slow
System performance issues.

**Patterns:**
- "system is running slow"
- "system is slow"
- "performance issues"

**Actions:**
1. Check CPU usage
2. Identify high-CPU jobs
3. Check disk I/O
4. Provide recommendations

#### find_user_jobs
Find jobs for user.

**Patterns:**
- "show jobs for user {user}"
- "find {user}'s jobs"
- "what is {user} running"

**Actions:**
1. Extract user parameter
2. Execute WRKACTJOB
3. Filter by user
4. Display results

#### disk_space
Disk space issues.

**Patterns:**
- "check disk space"
- "disk is full"
- "running out of space"

**Actions:**
1. Execute WRKDSKSTS
2. Identify low space
3. Suggest cleanup

#### error_investigation
Error investigation.

**Patterns:**
- "investigate errors"
- "check for errors"
- "show error messages"

**Actions:**
1. Execute DSPMSG
2. Parse error messages
3. Provide context

## MCP Tools API

### launch_session

Launch an IBM i session.

**Parameters:**
```typescript
{
  sessionName?: string;  // Session name from config
}
```

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Session launched successfully"
  }]
}
```

### execute_command

Execute an IBM i command.

**Parameters:**
```typescript
{
  command: string;       // Command to execute
  waitForCompletion?: boolean;
}
```

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Command executed: {command}"
  }]
}
```

### read_screen

Read current screen content.

**Parameters:** None

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Screen content..."
  }]
}
```

### send_keys

Send keyboard input.

**Parameters:**
```typescript
{
  keys: string;          // Keys to send
}
```

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Keys sent: {keys}"
  }]
}
```

### fill_fields

Fill form fields.

**Parameters:**
```typescript
{
  fields: Record<string, string>;  // Field name -> value
}
```

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Fields filled: {count}"
  }]
}
```

### navigate_menu

Navigate menu system.

**Parameters:**
```typescript
{
  path: string[];        // Menu path
}
```

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Navigated to: {path}"
  }]
}
```

### session_status

Get session status.

**Parameters:** None

**Returns:**
```typescript
{
  content: [{
    type: "text",
    text: "Session status: {status}"
  }]
}
```

## Configuration API

### loadConfig

Load configuration from file.

**Signature:**
```typescript
loadConfig(configPath: string): Config
```

### loadRules

Load safety rules.

**Signature:**
```typescript
loadRules(): Rules
```

### loadSkills

Load skill definitions.

**Signature:**
```typescript
loadSkills(): Skills
```

## Error Handling

All API functions may throw errors. Always use try-catch:

```typescript
try {
  const result = await aiContext.executeWorkflow('system_health_check');
} catch (error) {
  console.error('Workflow failed:', error.message);
}
```

## Type Definitions

### MappingResult
```typescript
interface MappingResult {
  command?: string;
  tool?: string;
  parameters?: any;
  confidence: number;
  explanation: string;
}
```

### Suggestion
```typescript
interface Suggestion {
  command: string;
  reason: string;
  priority: number;
}
```

### WorkflowResult
```typescript
interface WorkflowResult {
  success: boolean;
  results: any[];
  errors: any[];
}
```

### ScenarioResult
```typescript
interface ScenarioResult {
  success: boolean;
  response: string;
  actions: string[];
}
```

## Best Practices

1. **Always check confidence scores** before executing commands
2. **Handle errors gracefully** with try-catch blocks
3. **Validate parameters** before passing to functions
4. **Use workflows** for complex multi-step operations
5. **Check help system** for command syntax and examples
6. **Monitor performance** with performance tests
7. **Log important events** for debugging
8. **Test thoroughly** before deploying changes

## Version History

- **v0.1.0**: Initial release with core AI features
- Future versions will be documented here

## Support

For API questions or issues:
1. Check this reference documentation
2. Review [Developer Guide](DEVELOPER_GUIDE.md)
3. Check [User Guide](USER_GUIDE.md)
4. Open an issue with details