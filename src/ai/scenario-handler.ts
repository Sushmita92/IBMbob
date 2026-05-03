/**
 * Scenario Handler
 * Handle complete user scenarios from natural language to execution
 */

import { logger } from '../utils/logger.js';
import { mapNaturalLanguageToCommand } from './command-mapper.js';
import { WorkflowEngine } from './workflow-engine.js';
import { formatScreenResponse } from './response-formatter.js';
import { suggestNextCommands } from './suggestion-engine.js';

export interface ScenarioResult {
  success: boolean;
  response: string;
  actions: any[];
  suggestions?: string[];
  error?: string;
}

export interface ScenarioPattern {
  pattern: RegExp;
  workflow?: string;
  command?: string;
  response: string;
  priority: number;
}

/**
 * Scenario Handler Class
 */
export class ScenarioHandler {
  private workflowEngine: WorkflowEngine;
  private scenarios: ScenarioPattern[];

  constructor() {
    this.workflowEngine = new WorkflowEngine();
    this.scenarios = this.initializeScenarios();
  }

  /**
   * Initialize scenario patterns
   */
  private initializeScenarios(): ScenarioPattern[] {
    return [
      // System Performance
      {
        pattern: /system.*(slow|performance|running.*slow|sluggish)/i,
        workflow: 'performance_analysis',
        response: "I'll analyze system performance for you...",
        priority: 10
      },
      {
        pattern: /(check|analyze|diagnose).*(performance|speed)/i,
        workflow: 'performance_analysis',
        response: "I'll check system performance...",
        priority: 9
      },

      // System Health
      {
        pattern: /(system|health).*(check|status|ok|healthy)/i,
        workflow: 'system_health_check',
        response: "I'll perform a comprehensive system health check...",
        priority: 10
      },
      {
        pattern: /how.*(system|server)/i,
        workflow: 'system_health_check',
        response: "Let me check the system status...",
        priority: 8
      },

      // Job Management
      {
        pattern: /(find|show|list).*(job|jobs).*user/i,
        workflow: 'find_jobs_by_user',
        response: "I'll find all jobs for that user...",
        priority: 9
      },
      {
        pattern: /(what|which).*(job|jobs).*(running|active)/i,
        command: 'WRKACTJOB',
        response: "I'll show you all active jobs...",
        priority: 9
      },
      {
        pattern: /(check|view|show).*(job|jobs).*(status|details)/i,
        workflow: 'check_job_status',
        response: "I'll check the job status...",
        priority: 8
      },

      // Error Checking
      {
        pattern: /(error|problem|issue|fail).*(message|log)/i,
        workflow: 'check_error_messages',
        response: "I'll check for error messages...",
        priority: 10
      },
      {
        pattern: /(recent|latest|new).*(error|message|problem)/i,
        workflow: 'check_error_messages',
        response: "I'll check for recent errors...",
        priority: 9
      },
      {
        pattern: /(any|check).*(error|problem|issue)/i,
        command: 'DSPMSG',
        response: "I'll check for errors...",
        priority: 8
      },

      // Disk Space
      {
        pattern: /(disk|storage|space).*(usage|available|free|full)/i,
        command: 'WRKSYSSTS',
        response: "I'll check disk space usage...",
        priority: 9
      },
      {
        pattern: /(check|show).*(disk|storage)/i,
        command: 'WRKDSKSTS',
        response: "I'll check disk status...",
        priority: 8
      },

      // Library Operations
      {
        pattern: /(show|list|display).*(librar|lib)/i,
        workflow: 'library_check',
        response: "I'll show you the library list...",
        priority: 8
      },
      {
        pattern: /object.*in.*librar/i,
        command: 'WRKOBJ',
        response: "I'll show objects in the library...",
        priority: 7
      },

      // Messages
      {
        pattern: /(show|display|check).*(message|msg)/i,
        command: 'DSPMSG',
        response: "I'll display system messages...",
        priority: 8
      },

      // Spooled Files
      {
        pattern: /(spool|print|output).*(file|queue)/i,
        command: 'WRKSPLF',
        response: "I'll show spooled files...",
        priority: 7
      },

      // General Status
      {
        pattern: /(what|how).*(going|happening|status)/i,
        workflow: 'system_health_check',
        response: "Let me check the overall system status...",
        priority: 7
      }
    ];
  }

  /**
   * Handle a user scenario
   */
  async handleScenario(
    scenario: string,
    context: any = {},
    toolExecutor?: (tool: string, params: any) => Promise<any>
  ): Promise<ScenarioResult> {
    logger.info(`🎯 Handling scenario: "${scenario}"`);

    try {
      // Find matching scenario pattern
      const matchedScenario = this.findMatchingScenario(scenario);

      if (matchedScenario) {
        logger.info(`✅ Matched scenario pattern: ${matchedScenario.pattern}`);
        
        // Execute workflow if specified
        if (matchedScenario.workflow) {
          return await this.executeWorkflowScenario(
            matchedScenario,
            scenario,
            context,
            toolExecutor
          );
        }
        
        // Execute command if specified
        if (matchedScenario.command) {
          return await this.executeCommandScenario(
            matchedScenario,
            scenario,
            context
          );
        }
      }

      // Try natural language mapping
      logger.info('No direct scenario match, trying natural language mapping...');
      return await this.handleNaturalLanguageScenario(scenario, context);

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      logger.error(`❌ Error handling scenario: ${errorMsg}`);
      
      return {
        success: false,
        response: `I encountered an error while handling your request: ${errorMsg}`,
        actions: [],
        error: errorMsg
      };
    }
  }

  /**
   * Find matching scenario pattern
   */
  private findMatchingScenario(scenario: string): ScenarioPattern | null {
    const matches = this.scenarios
      .filter(s => s.pattern.test(scenario))
      .sort((a, b) => b.priority - a.priority);

    return matches.length > 0 ? matches[0] : null;
  }

  /**
   * Execute workflow-based scenario
   */
  private async executeWorkflowScenario(
    scenarioPattern: ScenarioPattern,
    scenario: string,
    context: any,
    toolExecutor?: (tool: string, params: any) => Promise<any>
  ): Promise<ScenarioResult> {
    logger.info(`🔄 Executing workflow: ${scenarioPattern.workflow}`);

    const actions: any[] = [];
    let response = scenarioPattern.response + '\n\n';

    // Execute workflow
    const workflowResult = await this.workflowEngine.executeWorkflow(
      scenarioPattern.workflow!,
      context,
      toolExecutor
    );

    actions.push({
      type: 'workflow',
      workflow: scenarioPattern.workflow,
      result: workflowResult
    });

    if (workflowResult.success) {
      response += `✅ Workflow completed successfully (${workflowResult.completedSteps}/${workflowResult.totalSteps} steps)\n\n`;
      
      // Format results
      if (workflowResult.results.length > 0) {
        response += this.formatWorkflowResults(workflowResult.results);
      }
    } else {
      response += `⚠️ Workflow completed with issues (${workflowResult.completedSteps}/${workflowResult.totalSteps} steps)\n\n`;
      
      if (workflowResult.errors.length > 0) {
        response += '**Errors:**\n';
        for (const error of workflowResult.errors) {
          response += `  • Step ${error.step}: ${error.error}\n`;
        }
      }
    }

    // Get suggestions
    const suggestions = suggestNextCommands('', scenarioPattern.workflow);

    return {
      success: workflowResult.success,
      response,
      actions,
      suggestions: suggestions.map(s => s.command)
    };
  }

  /**
   * Execute command-based scenario
   */
  private async executeCommandScenario(
    scenarioPattern: ScenarioPattern,
    scenario: string,
    context: any
  ): Promise<ScenarioResult> {
    logger.info(`⚡ Executing command: ${scenarioPattern.command}`);

    const actions: any[] = [];
    let response = scenarioPattern.response + '\n\n';

    actions.push({
      type: 'command',
      command: scenarioPattern.command
    });

    response += `**Command to execute:** \`${scenarioPattern.command}\`\n\n`;
    response += `Use the \`execute_command\` tool to run this command.`;

    // Get suggestions
    const suggestions = suggestNextCommands('', scenarioPattern.command);

    return {
      success: true,
      response,
      actions,
      suggestions: suggestions.map(s => s.command)
    };
  }

  /**
   * Handle natural language scenario
   */
  private async handleNaturalLanguageScenario(
    scenario: string,
    context: any
  ): Promise<ScenarioResult> {
    logger.info('🧠 Using natural language mapping...');

    const mapping = mapNaturalLanguageToCommand(scenario);
    const actions: any[] = [];
    let response = '';

    if (mapping.confidence < 0.5) {
      response = `I'm not sure how to handle: "${scenario}"\n\n`;
      response += `Confidence: ${(mapping.confidence * 100).toFixed(0)}%\n\n`;
      response += `Try asking about:\n`;
      response += `  • System status\n`;
      response += `  • Active jobs\n`;
      response += `  • Error messages\n`;
      response += `  • Disk space\n`;
      response += `  • Library list\n`;

      return {
        success: false,
        response,
        actions,
        error: 'Low confidence in command mapping'
      };
    }

    if (mapping.command) {
      actions.push({
        type: 'command',
        command: mapping.command,
        confidence: mapping.confidence
      });

      response = `I understand you want to: ${mapping.explanation}\n\n`;
      response += `**Command:** \`${mapping.command}\`\n`;
      response += `**Confidence:** ${(mapping.confidence * 100).toFixed(0)}%\n\n`;
      response += `Use the \`execute_command\` tool to run this command.`;

      // Get suggestions
      const suggestions = suggestNextCommands('', mapping.command);

      return {
        success: true,
        response,
        actions,
        suggestions: suggestions.map(s => s.command)
      };
    }

    return {
      success: false,
      response: 'Could not map scenario to a command or workflow.',
      actions,
      error: 'No command mapping found'
    };
  }

  /**
   * Format workflow results
   */
  private formatWorkflowResults(results: any[]): string {
    let formatted = '**Results:**\n';

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      formatted += `\nStep ${i + 1}:\n`;
      
      if (typeof result === 'string') {
        formatted += `  ${result}\n`;
      } else if (typeof result === 'object') {
        formatted += `  ${JSON.stringify(result, null, 2)}\n`;
      }
    }

    return formatted;
  }

  /**
   * Get scenario suggestions
   */
  getSuggestions(): string[] {
    return [
      'Check system status',
      'Show active jobs',
      'Check for errors',
      'View disk space',
      'Display library list',
      'Show system messages',
      'Analyze performance',
      'Find jobs for user'
    ];
  }

  /**
   * Get available workflows
   */
  getAvailableWorkflows(): Array<{ name: string; description: string }> {
    return this.workflowEngine.getAvailableWorkflows();
  }
}

// Made with Bob
