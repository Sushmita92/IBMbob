/**
 * AI Context Manager
 * Central manager for all AI features and context
 */

import { logger } from '../utils/logger.js';
import { HelpSystem } from './help-system.js';
import { WorkflowEngine } from './workflow-engine.js';
import { ScenarioHandler } from './scenario-handler.js';
import { mapNaturalLanguageToCommand, CommandMapping } from './command-mapper.js';
import { formatScreenResponse } from './response-formatter.js';
import { suggestNextCommands, formatSuggestions, CommandSuggestion } from './suggestion-engine.js';
import { getSafetyInfo, formatSafetyReport } from '../ibmi/safety-checker.js';
import * as fs from 'fs';
import * as path from 'path';

export interface AIConfig {
  naturalLanguage: { enabled: boolean; confidenceThreshold: number };
  suggestions: { enabled: boolean; maxSuggestions: number; includeInResponses: boolean };
  workflows: { enabled: boolean; maxSteps: number };
  help: { enabled: boolean; includeExamples: boolean };
  responseFormatting: { enabled: boolean; includeInsights: boolean; includeSuggestions: boolean };
  safety: { alwaysCheckCommands: boolean; showSafetyReports: boolean };
  scenarios: { enabled: boolean };
}

/**
 * AI Context Manager Class
 */
export class AIContext {
  private config: AIConfig;
  private helpSystem: HelpSystem;
  private workflowEngine: WorkflowEngine;
  private scenarioHandler: ScenarioHandler;
  private lastCommand?: string;
  private lastScreen?: string;
  private commandHistory: string[] = [];

  constructor() {
    this.config = this.loadConfig();
    this.helpSystem = new HelpSystem();
    this.workflowEngine = new WorkflowEngine();
    this.scenarioHandler = new ScenarioHandler();
    
    logger.info('✅ AI Context Manager initialized');
  }

  /**
   * Load AI configuration
   */
  private loadConfig(): AIConfig {
    try {
      const configPath = path.join(process.cwd(), 'config', 'ai-config.json');
      const configData = fs.readFileSync(configPath, 'utf-8');
      const config = JSON.parse(configData);
      logger.info('✅ AI configuration loaded');
      return config;
    } catch (error) {
      logger.warn('⚠️ Could not load AI config, using defaults');
      return {
        naturalLanguage: { enabled: true, confidenceThreshold: 0.7 },
        suggestions: { enabled: true, maxSuggestions: 5, includeInResponses: true },
        workflows: { enabled: true, maxSteps: 10 },
        help: { enabled: true, includeExamples: true },
        responseFormatting: { enabled: true, includeInsights: true, includeSuggestions: true },
        safety: { alwaysCheckCommands: true, showSafetyReports: true },
        scenarios: { enabled: true }
      };
    }
  }

  /**
   * Process natural language input
   */
  processNaturalLanguage(input: string): CommandMapping {
    if (!this.config.naturalLanguage.enabled) {
      return { confidence: 0, explanation: 'Natural language processing is disabled' };
    }

    const mapping = mapNaturalLanguageToCommand(input);
    
    if (mapping.confidence < this.config.naturalLanguage.confidenceThreshold) {
      logger.warn(`Low confidence mapping: ${mapping.confidence}`);
    }

    return mapping;
  }

  /**
   * Format screen response with AI enhancements
   */
  formatResponse(screenContent: string, command: string, context?: any): string {
    if (!this.config.responseFormatting.enabled) {
      return screenContent;
    }

    let response = formatScreenResponse(screenContent, command, context);

    // Add suggestions if enabled
    if (this.config.suggestions.enabled && this.config.responseFormatting.includeSuggestions) {
      const suggestions = this.getSuggestions(screenContent, command);
      if (suggestions.length > 0) {
        response += '\n' + formatSuggestions(suggestions);
      }
    }

    return response;
  }

  /**
   * Get command suggestions
   */
  getSuggestions(screenContent?: string, lastCommand?: string): CommandSuggestion[] {
    if (!this.config.suggestions.enabled) {
      return [];
    }

    const suggestions = suggestNextCommands(
      screenContent || this.lastScreen || '',
      lastCommand || this.lastCommand
    );

    return suggestions.slice(0, this.config.suggestions.maxSuggestions);
  }

  /**
   * Get help for a topic
   */
  getHelp(topic: string): string {
    if (!this.config.help.enabled) {
      return 'Help system is disabled';
    }

    return this.helpSystem.formatHelp(topic);
  }

  /**
   * Get command examples
   */
  getExamples(command: string): Array<{ description: string; example: string }> {
    if (!this.config.help.enabled) {
      return [];
    }

    return this.helpSystem.getExamples(command);
  }

  /**
   * Check command safety
   */
  checkSafety(command: string): string {
    if (!this.config.safety.alwaysCheckCommands) {
      return '';
    }

    const safetyInfo = getSafetyInfo(command);
    
    if (this.config.safety.showSafetyReports && 
        (safetyInfo.riskLevel === 'high' || safetyInfo.riskLevel === 'critical')) {
      return formatSafetyReport(command);
    }

    return safetyInfo.recommendation;
  }

  /**
   * Handle scenario
   */
  async handleScenario(
    scenario: string,
    context?: any,
    toolExecutor?: (tool: string, params: any) => Promise<any>
  ) {
    if (!this.config.scenarios.enabled) {
      return {
        success: false,
        response: 'Scenario handling is disabled',
        actions: []
      };
    }

    return await this.scenarioHandler.handleScenario(scenario, context, toolExecutor);
  }

  /**
   * Execute workflow
   */
  async executeWorkflow(
    workflowName: string,
    parameters?: any,
    toolExecutor?: (tool: string, params: any) => Promise<any>
  ) {
    if (!this.config.workflows.enabled) {
      return {
        success: false,
        results: [],
        errors: ['Workflows are disabled'],
        completedSteps: 0,
        totalSteps: 0
      };
    }

    return await this.workflowEngine.executeWorkflow(workflowName, parameters, toolExecutor);
  }

  /**
   * Update context
   */
  updateContext(command?: string, screen?: string): void {
    if (command) {
      this.lastCommand = command;
      this.commandHistory.push(command);
      
      // Keep only last 10 commands
      if (this.commandHistory.length > 10) {
        this.commandHistory.shift();
      }
    }

    if (screen) {
      this.lastScreen = screen;
    }
  }

  /**
   * Get context summary
   */
  getContextSummary(): string {
    let summary = '📊 **AI Context Summary**\n\n';
    
    if (this.lastCommand) {
      summary += `**Last Command:** \`${this.lastCommand}\`\n`;
    }
    
    if (this.commandHistory.length > 0) {
      summary += `**Command History:** ${this.commandHistory.length} commands\n`;
    }
    
    summary += `\n**AI Features:**\n`;
    summary += `  • Natural Language: ${this.config.naturalLanguage.enabled ? '✅' : '❌'}\n`;
    summary += `  • Suggestions: ${this.config.suggestions.enabled ? '✅' : '❌'}\n`;
    summary += `  • Workflows: ${this.config.workflows.enabled ? '✅' : '❌'}\n`;
    summary += `  • Help System: ${this.config.help.enabled ? '✅' : '❌'}\n`;
    summary += `  • Response Formatting: ${this.config.responseFormatting.enabled ? '✅' : '❌'}\n`;
    summary += `  • Safety Checks: ${this.config.safety.alwaysCheckCommands ? '✅' : '❌'}\n`;
    summary += `  • Scenarios: ${this.config.scenarios.enabled ? '✅' : '❌'}\n`;
    
    return summary;
  }

  /**
   * Get available workflows
   */
  getAvailableWorkflows(): Array<{ name: string; description: string }> {
    return this.workflowEngine.getAvailableWorkflows();
  }

  /**
   * Get scenario suggestions
   */
  getScenarioSuggestions(): string[] {
    return this.scenarioHandler.getSuggestions();
  }

  /**
   * Search help
   */
  searchHelp(query: string): Array<{ topic: string; relevance: number }> {
    return this.helpSystem.searchHelp(query);
  }

  /**
   * Get all help topics
   */
  getAllHelpTopics(): string[] {
    return this.helpSystem.getAllTopics();
  }
}

// Export singleton instance
export const aiContext = new AIContext();

// Made with Bob
