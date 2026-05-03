# IBM i MCP Server - User Guide

## Table of Contents
1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Natural Language Commands](#natural-language-commands)
4. [Available Workflows](#available-workflows)
5. [Help System](#help-system)
6. [Safety Features](#safety-features)
7. [Troubleshooting](#troubleshooting)

## Introduction

The IBM i MCP Server enables AI assistants to interact with IBM i systems through natural language commands. It provides intelligent command mapping, contextual suggestions, and automated workflows to simplify IBM i system administration.

### Key Features
- **Natural Language Processing**: Speak naturally to execute IBM i commands
- **Intelligent Suggestions**: Get context-aware next-step recommendations
- **Automated Workflows**: Execute multi-step procedures with a single command
- **Safety First**: Built-in safeguards prevent destructive operations
- **Help System**: Comprehensive help and examples always available

## Getting Started

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure your session:**
   - Copy `config/sessions.json.template` to `config/sessions.json`
   - Update with your IBM i connection details:
   ```json
   {
     "default": {
       "name": "My IBM i System",
       "host": "your-ibmi-host",
       "user": "your-username"
     }
   }
   ```

3. **Build the project:**
   ```bash
   npm run build
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

### First Commands

Try these natural language commands to get started:

- **"show me active jobs"** - Display currently running jobs
- **"check system status"** - View system performance metrics
- **"display error messages"** - Show recent error messages

## Natural Language Commands

The server understands various phrasings for common IBM i operations. You don't need to memorize exact syntax!

### System Status

**What you can say:**
- "check system status"
- "how is the system performing"
- "show system health"
- "what's the CPU usage"

**What it does:**
- Executes `WRKSYSSTS` command
- Displays CPU, memory, and disk usage
- Provides performance insights

### Job Management

**What you can say:**
- "show me active jobs"
- "display active jobs"
- "what jobs are running"
- "find jobs for user QSECOFR"
- "show jobs in subsystem QINTER"

**What it does:**
- Executes `WRKACTJOB` command
- Lists all active jobs with details
- Can filter by user or subsystem
- Provides job statistics

### Disk Management

**What you can say:**
- "show disk space"
- "check disk usage"
- "how much disk space is available"
- "display disk status"

**What it does:**
- Executes `WRKDSKSTS` command
- Shows disk usage by ASP
- Highlights low disk space warnings

### Error Checking

**What you can say:**
- "display error messages"
- "show recent errors"
- "check for problems"
- "what errors occurred"

**What it does:**
- Executes `DSPMSG` command
- Shows message queue contents
- Highlights critical errors

### Subsystem Management

**What you can say:**
- "show subsystems"
- "display subsystem status"
- "what subsystems are active"

**What it does:**
- Executes `WRKSBS` command
- Lists all subsystems
- Shows subsystem status

## Available Workflows

Workflows are pre-defined sequences of commands that accomplish common tasks.

### system_health_check

**Purpose:** Comprehensive system health analysis

**Usage:** 
- "run system health check"
- "perform health check"
- "check system health"

**What it does:**
1. Checks system status (CPU, memory, disk)
2. Lists active jobs
3. Checks for error messages
4. Provides summary report

**Example output:**
```
📊 System Health Check Results:

✅ CPU Usage: 45.2% (Normal)
✅ Active Jobs: 234 (Normal)
⚠️  Disk Usage: 87% (High - consider cleanup)
✅ No critical errors found

Recommendations:
- Monitor disk space closely
- Consider archiving old data
```

### performance_analysis

**Purpose:** Diagnose performance issues

**Usage:**
- "system is running slow"
- "analyze performance"
- "why is the system slow"

**What it does:**
1. Checks CPU utilization
2. Identifies high-CPU jobs
3. Checks disk I/O
4. Provides optimization suggestions

### find_jobs_by_user

**Purpose:** Find all jobs for a specific user

**Usage:**
- "show jobs for user QSECOFR"
- "find QSECOFR's jobs"
- "what is user user_id_pwd running"

**Parameters:**
- `user`: The user profile to search for

**What it does:**
1. Searches active jobs
2. Filters by user profile
3. Shows job details

### disk_space_analysis

**Purpose:** Detailed disk space analysis

**Usage:**
- "analyze disk space"
- "detailed disk report"

**What it does:**
1. Checks all ASPs
2. Identifies large objects
3. Suggests cleanup actions

## Help System

Get help anytime with natural language questions.

### Getting Help

**What you can say:**
- "help with system status"
- "how do I check disk space"
- "show me examples for WRKACTJOB"
- "what commands are available"

### Help Topics

Available help topics:
- `system_status` - System monitoring commands
- `job_management` - Job-related commands
- `disk_management` - Disk space commands
- `error_checking` - Error investigation
- `subsystem_management` - Subsystem commands

### Command Examples

Request examples for any command:
- "show examples for WRKACTJOB"
- "how do I use WRKSYSSTS"

**Example response:**
```
📚 Examples for WRKACTJOB:

1. Show all active jobs:
   "show me active jobs"

2. Filter by user:
   "show jobs for user QSECOFR"

3. Filter by subsystem:
   "show jobs in subsystem QINTER"
```

## Safety Features

The server includes multiple safety layers to prevent accidental damage.

### Command Classification

All commands are classified by risk level:
- **🟢 Safe**: Read-only operations (WRKACTJOB, WRKSYSSTS)
- **🟡 Moderate**: Configuration changes (CHGSYSVAL)
- **🔴 Destructive**: Data deletion or system changes (DLTF, ENDSYS)

### Confirmation Required

Destructive commands require explicit confirmation:

```
⚠️  WARNING: This command is destructive!
Command: DLTF FILE(MYLIB/MYFILE)
Risk Level: HIGH

This will permanently delete data.
Type 'CONFIRM' to proceed: _
```

### Safety Reports

After executing commands, you receive a safety report:

```
✅ Safety Check Passed
- Command: WRKACTJOB
- Risk Level: Safe (read-only)
- No confirmation required
```

### Blocked Operations

Some operations are blocked entirely:
- Commands without proper authorization
- Operations on system libraries
- Unrecognized destructive patterns

## Troubleshooting

### Common Issues

#### 1. Session Won't Launch

**Symptoms:**
- "Failed to launch session" error
- ACS window doesn't appear

**Solutions:**
- Verify ACS installation path in config
- Check session configuration in `config/sessions.json`
- Ensure ACS is properly installed
- Try launching ACS manually first

**Check configuration:**
```bash
npm run validate:config
```

#### 2. Commands Not Executing

**Symptoms:**
- Commands appear to run but nothing happens
- Timeout errors

**Solutions:**
- Ensure session is active and logged in
- Check command syntax
- Verify user has proper authority
- Check system message queue for errors

**Debug steps:**
```
1. "check session status"
2. "display error messages"
3. Review command history
```

#### 3. Screen Reading Errors

**Symptoms:**
- Garbled or incorrect screen content
- "Failed to read screen" errors

**Solutions:**
- Verify OCR is working properly
- Check screen capture settings
- Ensure ACS window is visible
- Try manual screen refresh

**Test screen reading:**
```bash
npm run test:screen-reading
```

#### 4. Natural Language Not Understood

**Symptoms:**
- "Low confidence" warnings
- Commands not mapped correctly

**Solutions:**
- Try alternative phrasings
- Use more specific terms
- Include parameters explicitly
- Check help for examples

**Example:**
Instead of: "do something with jobs"
Try: "show me active jobs"

#### 5. Performance Issues

**Symptoms:**
- Slow command execution
- Timeouts

**Solutions:**
- Check system load
- Reduce concurrent operations
- Clear command history
- Restart server

**Performance check:**
```bash
npm run test:performance
```

### Getting More Help

1. **Check logs:**
   - Review console output for errors
   - Check detailed logs in `.bob/` directory

2. **Run diagnostics:**
   ```bash
   npm run test:integration
   ```

3. **Review documentation:**
   - [Developer Guide](DEVELOPER_GUIDE.md)
   - [API Reference](API_REFERENCE.md)

4. **Common error codes:**
   - `CPF1234`: Authority violation
   - `CPF2110`: Library not found
   - `CPF9801`: Object not found

### Best Practices

1. **Start with read-only commands** to familiarize yourself
2. **Use workflows** for complex tasks
3. **Check help** when unsure about syntax
4. **Review safety warnings** before confirming destructive operations
5. **Monitor system status** regularly
6. **Keep sessions active** to avoid reconnection delays

### Tips for Success

- **Be specific**: "show jobs for user QSECOFR" is better than "show jobs"
- **Use natural language**: Don't worry about exact command syntax
- **Follow suggestions**: The system provides intelligent next-step recommendations
- **Check context**: Review screen content before executing commands
- **Use workflows**: Automate repetitive tasks with pre-defined workflows

## Advanced Features

### Command History

View your command history:
- "show command history"
- "what did I just run"

### Context Awareness

The system remembers context:
```
You: "show me active jobs"
System: [displays jobs]
You: "filter by user QSECOFR"
System: [filters previous results]
```

### Chaining Commands

Execute multiple commands in sequence:
- "check system status then show active jobs"
- "run health check and analyze performance"

### Custom Workflows

Create your own workflows by combining commands. See [Developer Guide](DEVELOPER_GUIDE.md) for details.

## Conclusion

The IBM i MCP Server makes IBM i administration accessible through natural language. Start with simple commands, explore workflows, and leverage the help system to become proficient quickly.

For technical details and customization, see the [Developer Guide](DEVELOPER_GUIDE.md).