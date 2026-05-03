# IBM i MCP Server - Developer Guide

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Module Structure](#module-structure)
3. [Adding New Features](#adding-new-features)
4. [Testing](#testing)
5. [Configuration](#configuration)
6. [Contributing](#contributing)

## Architecture Overview

The IBM i MCP Server is built with a modular architecture consisting of four main layers:

```
┌─────────────────────────────────────────┐
│           MCP Server Layer              │
│  (Model Context Protocol Interface)     │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│            AI Layer                     │
│  - Natural Language Processing          │
│  - Command Mapping                      │
│  - Response Formatting                  │
│  - Suggestion Engine                    │
│  - Workflow Engine                      │
│  - Help System                          │
│  - Scenario Handler                     │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│           Tools Layer                   │
│  - launch_session                       │
│  - execute_command                      │
│  - read_screen                          │
│  - send_keys                            │
│  - fill_fields                          │
│  - navigate_menu                        │
│  - session_status                       │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│         IBM i Layer                     │
│  - Command Detection                    │
│  - Field Detection                      │
│  - Field Navigation                     │
│  - Safety Checker                       │
│  - Error Handler                        │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│         Utilities Layer                 │
│  - PowerShell Execution                 │
│  - Screen Polling                       │
│  - Login Detection                      │
│  - Session Monitoring                   │
│  - Configuration Management             │
│  - Logging                              │
└─────────────────────────────────────────┘
```

### Layer Responsibilities

**MCP Server Layer:**
- Implements Model Context Protocol
- Handles tool registration and execution
- Manages client communication

**AI Layer:**
- Processes natural language input
- Maps phrases to commands
- Formats responses intelligently
- Generates contextual suggestions
- Executes multi-step workflows
- Provides help and documentation
- Handles complete scenarios

**Tools Layer:**
- Implements MCP tools
- Provides high-level operations
- Handles tool parameters
- Returns structured results

**IBM i Layer:**
- IBM i-specific logic
- Command validation
- Screen parsing
- Safety checks
- Error handling

**Utilities Layer:**
- Shared functionality
- System integration
- Configuration
- Logging

## Module Structure

```
src/
├── ai/                      # AI features
│   ├── command-mapper.ts    # Natural language → command mapping
│   ├── response-formatter.ts # Screen content → human-readable
│   ├── suggestion-engine.ts # Context-aware suggestions
│   ├── workflow-engine.ts   # Multi-step workflows
│   ├── help-system.ts       # Help and documentation
│   ├── scenario-handler.ts  # Complete scenario handling
│   └── ai-context.ts        # AI context management
│
├── tools/                   # MCP tools
│   ├── launch-session.ts    # Session management
│   ├── execute-command.ts   # Command execution
│   ├── read-screen.ts       # Screen reading
│   ├── send-keys.ts         # Keyboard input
│   ├── fill-fields.ts       # Form filling
│   ├── navigate-menu.ts     # Menu navigation
│   └── session-status.ts    # Session status
│
├── ibmi/                    # IBM i logic
│   ├── command-detector.ts  # Command detection
│   ├── command-line.ts      # Command line handling
│   ├── field-detector.ts    # Field detection
│   ├── field-navigator.ts   # Field navigation
│   ├── safety-checker.ts    # Safety validation
│   └── error-handler.ts     # Error handling
│
├── utils/                   # Utilities
│   ├── powershell.ts        # PowerShell execution
│   ├── screen-poller.ts     # Screen polling
│   ├── login-detector.ts    # Login detection
│   ├── session-monitor.ts   # Session monitoring
│   ├── config.ts            # Configuration
│   ├── logger.ts            # Logging
│   ├── command-history.ts   # Command history
│   └── reconnect-handler.ts # Reconnection
│
├── automation/              # Automation
│   └── screen-reader.ts     # OCR screen reading
│
├── types.ts                 # TypeScript types
└── index.ts                 # Entry point
```

## Adding New Features

### Adding a New Command Mapping

Edit `src/ai/command-mapper.ts`:

```typescript
const PHRASE_MAPPINGS: Record<string, CommandMapping> = {
  // Add your new phrase mapping
  "your new phrase": {
    command: "YOURCMD",
    confidence: 0.95,
    explanation: "Executes YOURCMD to do something"
  },
  
  // With parameters
  "show {object} details": {
    command: "DSPOBJD",
    confidence: 0.90,
    parameters: { object: "extracted_value" },
    explanation: "Displays object description"
  }
};
```

**Parameter Extraction:**

```typescript
// In extractParameters function
if (input.includes('for user')) {
  const userMatch = input.match(/for user (\w+)/i);
  if (userMatch) {
    parameters.user = userMatch[1].toUpperCase();
  }
}
```

### Adding a New Workflow

Edit `src/ai/workflow-engine.ts`:

```typescript
private workflows: Record<string, Workflow> = {
  "your_workflow_name": {
    name: "Your Workflow Name",
    description: "What this workflow does",
    steps: [
      {
        tool: "execute_command",
        params: { command: "CMD1" },
        description: "First step"
      },
      {
        tool: "read_screen",
        params: {},
        description: "Read results"
      },
      {
        tool: "execute_command",
        params: { command: "CMD2" },
        description: "Second step"
      }
    ],
    requiredParams: ["param1", "param2"]
  }
};
```

**Workflow with Conditional Logic:**

```typescript
async executeWorkflow(name: string, params: any): Promise<WorkflowResult> {
  const workflow = this.workflows[name];
  const results: any[] = [];
  
  for (const step of workflow.steps) {
    const result = await this.executeStep(step, params);
    results.push(result);
    
    // Conditional logic
    if (step.condition && !this.evaluateCondition(step.condition, result)) {
      break; // Stop workflow if condition not met
    }
    
    // Pass results to next step
    params = { ...params, ...result };
  }
  
  return { success: true, results, errors: [] };
}
```

### Adding a New Help Topic

Edit `src/ai/help-system.ts`:

```typescript
private helpDatabase: Record<string, HelpTopic> = {
  "your_topic": {
    title: "Your Topic Title",
    description: "Detailed description of the topic",
    commands: ["CMD1", "CMD2", "CMD3"],
    examples: [
      {
        description: "Example 1 description",
        example: "natural language example",
        command: "ACTUAL_COMMAND"
      },
      {
        description: "Example 2 description",
        example: "another example",
        command: "ANOTHER_CMD"
      }
    ],
    relatedTopics: ["related_topic1", "related_topic2"]
  }
};
```

### Adding a New Scenario

Edit `src/ai/scenario-handler.ts`:

```typescript
private scenarios: Record<string, Scenario> = {
  "your_scenario": {
    name: "Your Scenario Name",
    patterns: [
      /your pattern here/i,
      /alternative pattern/i
    ],
    handler: async (context: any) => {
      // Scenario logic
      const actions = [
        "execute_command: CMD1",
        "read_screen",
        "execute_command: CMD2"
      ];
      
      return {
        success: true,
        response: "Scenario completed successfully",
        actions: actions
      };
    }
  }
};
```

### Adding a New Tool

1. **Create tool file** in `src/tools/`:

```typescript
// src/tools/your-tool.ts
import { z } from 'zod';

const YourToolArgsSchema = z.object({
  param1: z.string().describe("Description of param1"),
  param2: z.number().optional().describe("Optional param2")
});

export async function yourTool(args: z.infer<typeof YourToolArgsSchema>) {
  // Tool implementation
  const { param1, param2 } = args;
  
  try {
    // Do something
    const result = await doSomething(param1, param2);
    
    return {
      content: [{
        type: "text",
        text: `Result: ${result}`
      }]
    };
  } catch (error) {
    throw new Error(`Tool failed: ${error.message}`);
  }
}

export const yourToolDefinition = {
  name: "your_tool",
  description: "What your tool does",
  inputSchema: zodToJsonSchema(YourToolArgsSchema)
};
```

2. **Register tool** in `src/index.ts`:

```typescript
import { yourTool, yourToolDefinition } from './tools/your-tool.js';

// In tool registration
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    // ... existing tools
    yourToolDefinition
  ]
}));

// In tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  switch (request.params.name) {
    // ... existing cases
    case "your_tool":
      return await yourTool(request.params.arguments);
  }
});
```

### Adding Response Formatters

Edit `src/ai/response-formatter.ts`:

```typescript
export function parseYourCommand(screenContent: string): YourResult {
  const lines = screenContent.split('\n');
  const result: YourResult = {
    // Initialize result structure
  };
  
  // Parse screen content
  for (const line of lines) {
    if (line.includes('pattern')) {
      // Extract data
      result.field = extractValue(line);
    }
  }
  
  return result;
}

export function formatYourResponse(data: YourResult): string {
  let response = '📊 Your Command Results:\n\n';
  
  // Format data
  response += `Field: ${data.field}\n`;
  
  // Add insights
  if (data.field > threshold) {
    response += '\n⚠️  Warning: Field exceeds threshold\n';
  }
  
  return response;
}
```

## Testing

### Running Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# Performance tests
npm run test:performance

# Error scenarios
npm run test:errors

# With coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### Writing Unit Tests

Create test file in `tests/unit/`:

```typescript
import { yourFunction } from '../../src/your-module';

describe('Your Module', () => {
  test('should do something', () => {
    const result = yourFunction('input');
    expect(result).toBe('expected');
  });
  
  test('should handle errors', () => {
    expect(() => yourFunction(null)).toThrow();
  });
});
```

### Writing Integration Tests

Create test file in `tests/integration/`:

```typescript
import { aiContext } from '../../src/ai/ai-context';

describe('Integration Test', () => {
  test('should process end-to-end', async () => {
    const mapping = aiContext.processNaturalLanguage('input');
    expect(mapping.command).toBeDefined();
    
    const result = await executeCommand(mapping.command);
    expect(result.success).toBe(true);
  });
});
```

### Test Coverage

Maintain minimum 70% coverage:

```bash
npm run test:coverage
```

View coverage report in `coverage/index.html`.

## Configuration

### AI Configuration

Edit `config/ai-config.json`:

```json
{
  "naturalLanguage": {
    "enabled": true,
    "confidenceThreshold": 0.7,
    "maxSuggestions": 5
  },
  "suggestions": {
    "enabled": true,
    "contextWindow": 3
  },
  "workflows": {
    "enabled": true,
    "maxSteps": 10,
    "timeout": 30000
  },
  "help": {
    "enabled": true,
    "includeExamples": true
  }
}
```

### Session Configuration

Edit `config/sessions.json`:

```json
{
  "default": {
    "name": "Production System",
    "host": "prod.example.com",
    "user": "ADMIN",
    "acsPath": "C:/Program Files/IBM/Client Access/Start_Programs/Windows_x86-64"
  },
  "dev": {
    "name": "Development System",
    "host": "dev.example.com",
    "user": "DEVUSER",
    "acsPath": "C:/Program Files/IBM/Client Access/Start_Programs/Windows_x86-64"
  }
}
```

### Rules Configuration

Edit `config/rules.json` to add safety rules:

```json
{
  "destructiveCommands": [
    "DLTF", "DLTLIB", "CLRPFM", "ENDSYS"
  ],
  "requireConfirmation": [
    "CHGSYSVAL", "WRKSYSVAL"
  ],
  "blocked": [
    "PWRDWNSYS"
  ]
}
```

## Contributing

### Development Workflow

1. **Create feature branch:**
   ```bash
   git checkout -b feature/your-feature
   ```

2. **Make changes:**
   - Follow TypeScript best practices
   - Add tests for new features
   - Update documentation

3. **Run tests:**
   ```bash
   npm run test:all
   ```

4. **Build:**
   ```bash
   npm run build
   ```

5. **Submit pull request:**
   - Describe changes
   - Reference issues
   - Include test results

### Code Style

- Use TypeScript strict mode
- Follow ESLint rules
- Use meaningful variable names
- Add JSDoc comments for public APIs
- Keep functions small and focused

### Commit Messages

Follow conventional commits:

```
feat: add new workflow for disk analysis
fix: correct parameter extraction in command mapper
docs: update developer guide with new examples
test: add unit tests for suggestion engine
refactor: simplify response formatter logic
```

### Documentation

Update documentation when adding features:

- User-facing features → `docs/USER_GUIDE.md`
- Developer features → `docs/DEVELOPER_GUIDE.md`
- API changes → `docs/API_REFERENCE.md`

### Performance Considerations

- Command mapping should complete in < 100ms
- Response formatting should complete in < 200ms
- Suggestion generation should complete in < 150ms
- Workflows should have configurable timeouts
- Memory usage should be monitored

### Security Considerations

- Never log sensitive data (passwords, etc.)
- Validate all user input
- Use safety checker for destructive commands
- Implement proper error handling
- Follow principle of least privilege

## Debugging

### Enable Debug Logging

Set environment variable:

```bash
DEBUG=ibmi-mcp:* npm start
```

### Common Debug Scenarios

**Command not mapping correctly:**
```typescript
// Add logging in command-mapper.ts
console.log('Input:', input);
console.log('Mapped to:', result);
console.log('Confidence:', result.confidence);
```

**Workflow failing:**
```typescript
// Add logging in workflow-engine.ts
console.log('Executing step:', step);
console.log('Step result:', result);
console.log('Accumulated params:', params);
```

**Screen parsing issues:**
```typescript
// Add logging in response-formatter.ts
console.log('Raw screen:', screenContent);
console.log('Parsed data:', parsedData);
```

## Best Practices

1. **Modularity**: Keep modules focused and independent
2. **Error Handling**: Always handle errors gracefully
3. **Testing**: Write tests before implementing features
4. **Documentation**: Document as you code
5. **Performance**: Profile and optimize critical paths
6. **Security**: Validate input, sanitize output
7. **Logging**: Log important events, not everything
8. **Configuration**: Make behavior configurable
9. **Backwards Compatibility**: Don't break existing APIs
10. **Code Review**: Review all changes before merging

## Resources

- [Model Context Protocol Specification](https://modelcontextprotocol.io)
- [IBM i Documentation](https://www.ibm.com/docs/en/i)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)

## Support

For questions or issues:
1. Check existing documentation
2. Search closed issues
3. Open a new issue with details
4. Include logs and reproduction steps