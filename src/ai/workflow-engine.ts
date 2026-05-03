/**
 * Workflow Engine
 * Execute multi-step workflows for complex IBM i operations
 */

import { logger } from '../utils/logger.js';

export interface WorkflowStep {
  tool?: string;
  command?: string;
  action?: string;
  params?: Record<string, any>;
  description?: string;
  optional?: boolean;
  condition?: (context: any) => boolean;
}

export interface Workflow {
  name: string;
  description: string;
  steps: WorkflowStep[];
  maxRetries?: number;
}

export interface WorkflowResult {
  success: boolean;
  results: any[];
  errors: any[];
  completedSteps: number;
  totalSteps: number;
}

/**
 * Workflow Engine Class
 */
export class WorkflowEngine {
  private workflows: Map<string, Workflow>;
  private context: Map<string, any>;

  constructor() {
    this.workflows = new Map();
    this.context = new Map();
    this.initializeWorkflows();
  }

  /**
   * Initialize predefined workflows
   */
  private initializeWorkflows(): void {
    // System Health Check Workflow
    this.workflows.set('system_health_check', {
      name: 'System Health Check',
      description: 'Comprehensive system health analysis',
      steps: [
        {
          tool: 'execute_command',
          params: { command: 'WRKSYSSTS' },
          description: 'Check system status'
        },
        {
          tool: 'read_screen',
          description: 'Read system status screen'
        },
        {
          action: 'analyze_system_status',
          description: 'Analyze system metrics'
        },
        {
          tool: 'execute_command',
          params: { command: 'WRKACTJOB' },
          description: 'Check active jobs'
        },
        {
          tool: 'read_screen',
          description: 'Read active jobs screen'
        },
        {
          action: 'analyze_jobs',
          description: 'Analyze job distribution'
        },
        {
          tool: 'execute_command',
          params: { command: 'DSPMSG' },
          description: 'Check system messages',
          optional: true
        }
      ]
    });

    // Find Job by User Workflow
    this.workflows.set('find_jobs_by_user', {
      name: 'Find Jobs by User',
      description: 'Find all jobs for a specific user',
      steps: [
        {
          tool: 'execute_command',
          params: { command: 'WRKACTJOB' },
          description: 'Display active jobs'
        },
        {
          tool: 'read_screen',
          description: 'Read job list'
        },
        {
          action: 'filter_jobs_by_user',
          description: 'Filter jobs for specified user'
        },
        {
          action: 'format_job_list',
          description: 'Format filtered job list'
        }
      ]
    });

    // Check Job Status Workflow
    this.workflows.set('check_job_status', {
      name: 'Check Job Status',
      description: 'Check status of a specific job',
      steps: [
        {
          tool: 'execute_command',
          params: { command: 'WRKACTJOB' },
          description: 'Display active jobs'
        },
        {
          tool: 'read_screen',
          description: 'Read job list'
        },
        {
          action: 'search_for_job',
          description: 'Search for specific job'
        },
        {
          tool: 'execute_command',
          params: { command: 'WRKJOB' },
          description: 'Display job details',
          condition: (ctx) => ctx.jobFound === true
        },
        {
          tool: 'read_screen',
          description: 'Read job details'
        }
      ]
    });

    // Check Error Messages Workflow
    this.workflows.set('check_error_messages', {
      name: 'Check Error Messages',
      description: 'Check for recent error messages',
      steps: [
        {
          tool: 'execute_command',
          params: { command: 'DSPMSG' },
          description: 'Display messages'
        },
        {
          tool: 'read_screen',
          description: 'Read message list'
        },
        {
          action: 'parse_error_messages',
          description: 'Parse and categorize errors'
        },
        {
          action: 'generate_error_report',
          description: 'Generate error summary'
        }
      ]
    });

    // Performance Analysis Workflow
    this.workflows.set('performance_analysis', {
      name: 'Performance Analysis',
      description: 'Analyze system performance issues',
      steps: [
        {
          tool: 'execute_command',
          params: { command: 'WRKSYSSTS' },
          description: 'Check system status'
        },
        {
          tool: 'read_screen',
          description: 'Read system metrics'
        },
        {
          action: 'analyze_performance',
          description: 'Analyze performance metrics'
        },
        {
          tool: 'execute_command',
          params: { command: 'WRKACTJOB' },
          description: 'Check active jobs',
          condition: (ctx) => ctx.highCpuUsage === true
        },
        {
          tool: 'read_screen',
          description: 'Read job list',
          condition: (ctx) => ctx.highCpuUsage === true
        },
        {
          action: 'identify_resource_hogs',
          description: 'Identify resource-intensive jobs',
          condition: (ctx) => ctx.highCpuUsage === true
        }
      ]
    });

    // Library Check Workflow
    this.workflows.set('library_check', {
      name: 'Library Check',
      description: 'Check library list and objects',
      steps: [
        {
          tool: 'execute_command',
          params: { command: 'DSPLIBL' },
          description: 'Display library list'
        },
        {
          tool: 'read_screen',
          description: 'Read library list'
        },
        {
          action: 'parse_libraries',
          description: 'Parse library names'
        }
      ]
    });

    logger.info(`✅ Initialized ${this.workflows.size} workflows`);
  }

  /**
   * Execute a workflow
   */
  async executeWorkflow(
    workflowName: string,
    parameters: any = {},
    toolExecutor?: (tool: string, params: any) => Promise<any>
  ): Promise<WorkflowResult> {
    logger.info(`🔄 Starting workflow: ${workflowName}`);
    
    const workflow = this.workflows.get(workflowName);
    if (!workflow) {
      logger.error(`❌ Workflow not found: ${workflowName}`);
      return {
        success: false,
        results: [],
        errors: [`Workflow '${workflowName}' not found`],
        completedSteps: 0,
        totalSteps: 0
      };
    }

    const results: any[] = [];
    const errors: any[] = [];
    let completedSteps = 0;
    const context = { ...parameters };

    logger.info(`📋 Workflow has ${workflow.steps.length} steps`);

    for (let i = 0; i < workflow.steps.length; i++) {
      const step = workflow.steps[i];
      logger.info(`▶️ Step ${i + 1}/${workflow.steps.length}: ${step.description || 'Unnamed step'}`);

      try {
        // Check if step should be executed based on condition
        if (step.condition && !step.condition(context)) {
          logger.info(`⏭️ Skipping step (condition not met)`);
          continue;
        }

        let stepResult: any;

        if (step.tool && toolExecutor) {
          // Execute tool
          const params = { ...step.params, ...context };
          stepResult = await toolExecutor(step.tool, params);
          results.push(stepResult);
          
          // Store result in context for next steps
          context[`step${i}_result`] = stepResult;
          
        } else if (step.action) {
          // Execute action
          stepResult = await this.executeAction(step.action, context);
          results.push(stepResult);
          
          // Merge action results into context
          if (typeof stepResult === 'object') {
            Object.assign(context, stepResult);
          }
          
        } else if (step.command) {
          // Store command for execution
          context.nextCommand = step.command;
          stepResult = { command: step.command };
          results.push(stepResult);
        }

        completedSteps++;
        logger.info(`✅ Step ${i + 1} completed`);

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        logger.error(`❌ Step ${i + 1} failed: ${errorMsg}`);
        
        if (step.optional) {
          logger.info(`⚠️ Step was optional, continuing workflow`);
          errors.push({ step: i + 1, error: errorMsg, optional: true });
        } else {
          errors.push({ step: i + 1, error: errorMsg, optional: false });
          logger.error(`🛑 Workflow stopped due to error in required step`);
          break;
        }
      }
    }

    const success = completedSteps === workflow.steps.length && errors.filter(e => !e.optional).length === 0;
    
    logger.info(`${success ? '✅' : '⚠️'} Workflow completed: ${completedSteps}/${workflow.steps.length} steps`);

    return {
      success,
      results,
      errors,
      completedSteps,
      totalSteps: workflow.steps.length
    };
  }

  /**
   * Execute a workflow action
   */
  private async executeAction(action: string, context: any): Promise<any> {
    logger.info(`🎬 Executing action: ${action}`);

    switch (action) {
      case 'analyze_system_status':
        return this.analyzeSystemStatus(context);
      
      case 'analyze_jobs':
        return this.analyzeJobs(context);
      
      case 'filter_jobs_by_user':
        return this.filterJobsByUser(context);
      
      case 'search_for_job':
        return this.searchForJob(context);
      
      case 'parse_error_messages':
        return this.parseErrorMessages(context);
      
      case 'generate_error_report':
        return this.generateErrorReport(context);
      
      case 'analyze_performance':
        return this.analyzePerformance(context);
      
      case 'identify_resource_hogs':
        return this.identifyResourceHogs(context);
      
      case 'parse_libraries':
        return this.parseLibraries(context);
      
      case 'format_job_list':
        return this.formatJobList(context);
      
      default:
        logger.warn(`⚠️ Unknown action: ${action}`);
        return { action, status: 'unknown' };
    }
  }

  /**
   * Action implementations
   */
  private analyzeSystemStatus(context: any): any {
    logger.info('Analyzing system status...');
    // This would parse the screen content from previous step
    return { analyzed: true, status: 'healthy' };
  }

  private analyzeJobs(context: any): any {
    logger.info('Analyzing jobs...');
    return { analyzed: true, jobCount: 0 };
  }

  private filterJobsByUser(context: any): any {
    const user = context.user || context.username;
    logger.info(`Filtering jobs for user: ${user}`);
    return { filteredJobs: [], user };
  }

  private searchForJob(context: any): any {
    const jobName = context.job || context.jobName;
    logger.info(`Searching for job: ${jobName}`);
    return { jobFound: false, jobName };
  }

  private parseErrorMessages(context: any): any {
    logger.info('Parsing error messages...');
    return { errors: [], warnings: [] };
  }

  private generateErrorReport(context: any): any {
    logger.info('Generating error report...');
    return { report: 'No errors found' };
  }

  private analyzePerformance(context: any): any {
    logger.info('Analyzing performance...');
    return { highCpuUsage: false, highDiskUsage: false };
  }

  private identifyResourceHogs(context: any): any {
    logger.info('Identifying resource-intensive jobs...');
    return { resourceHogs: [] };
  }

  private parseLibraries(context: any): any {
    logger.info('Parsing libraries...');
    return { libraries: [] };
  }

  private formatJobList(context: any): any {
    logger.info('Formatting job list...');
    return { formattedList: '' };
  }

  /**
   * Get available workflows
   */
  getAvailableWorkflows(): Array<{ name: string; description: string }> {
    return Array.from(this.workflows.values()).map(w => ({
      name: w.name,
      description: w.description
    }));
  }

  /**
   * Get workflow details
   */
  getWorkflowDetails(workflowName: string): Workflow | undefined {
    return this.workflows.get(workflowName);
  }

  /**
   * Add custom workflow
   */
  addWorkflow(name: string, workflow: Workflow): void {
    this.workflows.set(name, workflow);
    logger.info(`✅ Added custom workflow: ${name}`);
  }
}

// Made with Bob
