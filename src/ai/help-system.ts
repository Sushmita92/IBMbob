/**
 * Help System
 * Provide help and guidance for IBM i operations
 */

import { logger } from '../utils/logger.js';

export interface HelpTopic {
  title: string;
  description: string;
  commands: string[];
  examples: Array<{ description: string; example: string }>;
  relatedTopics?: string[];
  tips?: string[];
}

/**
 * Help System Class
 */
export class HelpSystem {
  private helpDatabase: Map<string, HelpTopic>;

  constructor() {
    this.helpDatabase = new Map();
    this.initializeHelpDatabase();
  }

  /**
   * Initialize help database with IBM i topics
   */
  private initializeHelpDatabase(): void {
    // System Status
    this.helpDatabase.set('system_status', {
      title: 'Checking System Status',
      description: 'Monitor system performance, CPU usage, disk space, and active jobs',
      commands: ['WRKSYSSTS', 'WRKSYSACT', 'WRKDSKSTS'],
      examples: [
        { description: 'View overall system status', example: 'WRKSYSSTS' },
        { description: 'View detailed system activity', example: 'WRKSYSACT' },
        { description: 'Check disk status', example: 'WRKDSKSTS' }
      ],
      relatedTopics: ['active_jobs', 'disk_space', 'performance'],
      tips: [
        'Check WRKSYSSTS regularly to monitor system health',
        'High CPU usage (>80%) may indicate performance issues',
        'Monitor disk usage to prevent space issues'
      ]
    });

    // Active Jobs
    this.helpDatabase.set('active_jobs', {
      title: 'Viewing Active Jobs',
      description: 'View and manage currently running jobs on the system',
      commands: ['WRKACTJOB', 'WRKJOB', 'WRKSBMJOB'],
      examples: [
        { description: 'View all active jobs', example: 'WRKACTJOB' },
        { description: 'View specific job details', example: 'WRKJOB JOB(QZDASOINIT)' },
        { description: 'View submitted jobs', example: 'WRKSBMJOB' }
      ],
      relatedTopics: ['system_status', 'job_management'],
      tips: [
        'Use option 5 to view job details',
        'Use option 3 to hold a job',
        'Use option 4 to end a job (requires confirmation)'
      ]
    });

    // Disk Space
    this.helpDatabase.set('disk_space', {
      title: 'Checking Disk Space',
      description: 'Monitor disk usage and available storage',
      commands: ['WRKSYSSTS', 'WRKDSKSTS', 'RCLSTG'],
      examples: [
        { description: 'View system status with disk info', example: 'WRKSYSSTS' },
        { description: 'View detailed disk status', example: 'WRKDSKSTS' },
        { description: 'Reclaim storage (if needed)', example: 'RCLSTG' }
      ],
      relatedTopics: ['system_status', 'performance'],
      tips: [
        'Keep disk usage below 80% for optimal performance',
        'Use RCLSTG to free up space',
        'Monitor ASP (Auxiliary Storage Pool) usage'
      ]
    });

    // Messages
    this.helpDatabase.set('messages', {
      title: 'Viewing System Messages',
      description: 'Check for error messages, warnings, and system notifications',
      commands: ['DSPMSG', 'DSPJOBLOG', 'WRKPRB'],
      examples: [
        { description: 'Display system messages', example: 'DSPMSG' },
        { description: 'Display job log', example: 'DSPJOBLOG' },
        { description: 'Work with problems', example: 'WRKPRB' }
      ],
      relatedTopics: ['error_handling', 'troubleshooting'],
      tips: [
        'Check DSPMSG regularly for system issues',
        'CPF messages indicate system errors',
        'Review job logs for detailed error information'
      ]
    });

    // Libraries
    this.helpDatabase.set('libraries', {
      title: 'Working with Libraries',
      description: 'Manage library lists and work with library objects',
      commands: ['DSPLIBL', 'WRKOBJ', 'ADDLIBLE', 'RMVLIBLE'],
      examples: [
        { description: 'Display library list', example: 'DSPLIBL' },
        { description: 'Work with objects in library', example: 'WRKOBJ LIB(MYLIB)' },
        { description: 'Add library to list', example: 'ADDLIBLE LIB(MYLIB)' },
        { description: 'Remove library from list', example: 'RMVLIBLE LIB(MYLIB)' }
      ],
      relatedTopics: ['objects', 'file_management'],
      tips: [
        'Library list determines object search order',
        'Use WRKOBJ to find objects in a library',
        'Be careful when modifying production libraries'
      ]
    });

    // Job Management
    this.helpDatabase.set('job_management', {
      title: 'Managing Jobs',
      description: 'Start, stop, and monitor jobs',
      commands: ['WRKJOB', 'ENDJOB', 'SBMJOB', 'DSPJOBLOG'],
      examples: [
        { description: 'Work with a job', example: 'WRKJOB JOB(MYJOB)' },
        { description: 'End a job', example: 'ENDJOB JOB(MYJOB) OPTION(*IMMED)' },
        { description: 'Submit a job', example: 'SBMJOB CMD(CALL PGM(MYPGM))' },
        { description: 'View job log', example: 'DSPJOBLOG JOB(MYJOB)' }
      ],
      relatedTopics: ['active_jobs', 'troubleshooting'],
      tips: [
        'Always check job log before ending a job',
        'Use OPTION(*CNTRLD) for graceful job termination',
        'OPTION(*IMMED) forces immediate termination'
      ]
    });

    // Spooled Files
    this.helpDatabase.set('spooled_files', {
      title: 'Working with Spooled Files',
      description: 'Manage print output and spooled files',
      commands: ['WRKSPLF', 'DSPSPLF', 'DLTSPLF', 'WRKOUTQ'],
      examples: [
        { description: 'Work with spooled files', example: 'WRKSPLF' },
        { description: 'Display a spooled file', example: 'DSPSPLF FILE(QPRINT)' },
        { description: 'Delete spooled files', example: 'DLTSPLF FILE(QPRINT)' },
        { description: 'Work with output queues', example: 'WRKOUTQ' }
      ],
      relatedTopics: ['job_management', 'file_management'],
      tips: [
        'Use option 5 to display spool file contents',
        'Delete old spool files to free up space',
        'Check output queues for held files'
      ]
    });

    // Performance
    this.helpDatabase.set('performance', {
      title: 'Performance Troubleshooting',
      description: 'Diagnose and resolve performance issues',
      commands: ['WRKSYSSTS', 'WRKACTJOB', 'WRKSYSACT', 'WRKDSKSTS'],
      examples: [
        { description: 'Check system performance', example: 'WRKSYSSTS' },
        { description: 'Find resource-intensive jobs', example: 'WRKACTJOB' },
        { description: 'View system activity', example: 'WRKSYSACT' },
        { description: 'Check disk I/O', example: 'WRKDSKSTS' }
      ],
      relatedTopics: ['system_status', 'active_jobs', 'disk_space'],
      tips: [
        'High CPU usage may indicate runaway jobs',
        'Check for jobs in MSGW (message wait) status',
        'Monitor disk I/O for bottlenecks',
        'Review job logs for performance issues'
      ]
    });

    // Error Handling
    this.helpDatabase.set('error_handling', {
      title: 'Handling Errors',
      description: 'Diagnose and resolve system errors',
      commands: ['DSPMSG', 'DSPJOBLOG', 'WRKPRB', 'DSPLOG'],
      examples: [
        { description: 'Display error messages', example: 'DSPMSG' },
        { description: 'View job log for errors', example: 'DSPJOBLOG' },
        { description: 'Work with problems', example: 'WRKPRB' },
        { description: 'Display system log', example: 'DSPLOG' }
      ],
      relatedTopics: ['messages', 'troubleshooting'],
      tips: [
        'CPF messages indicate system errors',
        'MCH messages indicate machine errors',
        'SQL messages indicate database errors',
        'Always check job log for detailed error info'
      ]
    });

    // Troubleshooting
    this.helpDatabase.set('troubleshooting', {
      title: 'General Troubleshooting',
      description: 'Steps for diagnosing system issues',
      commands: ['WRKSYSSTS', 'WRKACTJOB', 'DSPMSG', 'DSPJOBLOG'],
      examples: [
        { description: 'Step 1: Check system status', example: 'WRKSYSSTS' },
        { description: 'Step 2: Check active jobs', example: 'WRKACTJOB' },
        { description: 'Step 3: Check messages', example: 'DSPMSG' },
        { description: 'Step 4: Review job logs', example: 'DSPJOBLOG' }
      ],
      relatedTopics: ['error_handling', 'performance', 'messages'],
      tips: [
        'Start with system status to get overview',
        'Check for error messages',
        'Review job logs for detailed information',
        'Look for patterns in errors or performance issues'
      ]
    });

    logger.info(`✅ Initialized help database with ${this.helpDatabase.size} topics`);
  }

  /**
   * Get help for a specific topic
   */
  getHelp(topic: string): HelpTopic | null {
    const normalizedTopic = topic.toLowerCase().replace(/\s+/g, '_');
    const helpTopic = this.helpDatabase.get(normalizedTopic);
    
    if (helpTopic) {
      logger.info(`📖 Retrieved help for topic: ${topic}`);
      return helpTopic;
    }
    
    // Try to find partial match
    for (const [key, value] of this.helpDatabase.entries()) {
      if (key.includes(normalizedTopic) || normalizedTopic.includes(key)) {
        logger.info(`📖 Found partial match for topic: ${topic} -> ${key}`);
        return value;
      }
    }
    
    logger.warn(`❌ No help found for topic: ${topic}`);
    return null;
  }

  /**
   * Get command examples
   */
  getExamples(command: string): Array<{ description: string; example: string }> {
    const examples: Array<{ description: string; example: string }> = [];
    const upperCommand = command.toUpperCase();
    
    for (const topic of this.helpDatabase.values()) {
      if (topic.commands.some(cmd => cmd.toUpperCase().includes(upperCommand))) {
        examples.push(...topic.examples.filter(ex => 
          ex.example.toUpperCase().includes(upperCommand)
        ));
      }
    }
    
    logger.info(`Found ${examples.length} examples for command: ${command}`);
    return examples;
  }

  /**
   * Search help database
   */
  searchHelp(query: string): Array<{ topic: string; relevance: number }> {
    const results: Array<{ topic: string; relevance: number }> = [];
    const lowerQuery = query.toLowerCase();
    
    for (const [key, topic] of this.helpDatabase.entries()) {
      let relevance = 0;
      
      // Check title
      if (topic.title.toLowerCase().includes(lowerQuery)) {
        relevance += 10;
      }
      
      // Check description
      if (topic.description.toLowerCase().includes(lowerQuery)) {
        relevance += 5;
      }
      
      // Check commands
      if (topic.commands.some(cmd => cmd.toLowerCase().includes(lowerQuery))) {
        relevance += 8;
      }
      
      // Check examples
      if (topic.examples.some(ex => 
        ex.description.toLowerCase().includes(lowerQuery) ||
        ex.example.toLowerCase().includes(lowerQuery)
      )) {
        relevance += 3;
      }
      
      if (relevance > 0) {
        results.push({ topic: key, relevance });
      }
    }
    
    // Sort by relevance
    results.sort((a, b) => b.relevance - a.relevance);
    
    logger.info(`Found ${results.length} help topics matching: ${query}`);
    return results;
  }

  /**
   * Get all available topics
   */
  getAllTopics(): string[] {
    return Array.from(this.helpDatabase.keys());
  }

  /**
   * Format help topic for display
   */
  formatHelp(topic: string): string {
    const helpTopic = this.getHelp(topic);
    
    if (!helpTopic) {
      return `❌ No help available for: ${topic}\n\nAvailable topics:\n${this.getAllTopics().map(t => `  • ${t}`).join('\n')}`;
    }
    
    let formatted = `📖 **${helpTopic.title}**\n\n`;
    formatted += `${helpTopic.description}\n\n`;
    
    formatted += `**Commands:**\n`;
    for (const cmd of helpTopic.commands) {
      formatted += `  • \`${cmd}\`\n`;
    }
    formatted += `\n`;
    
    formatted += `**Examples:**\n`;
    for (const example of helpTopic.examples) {
      formatted += `  • ${example.description}\n`;
      formatted += `    \`${example.example}\`\n`;
    }
    formatted += `\n`;
    
    if (helpTopic.tips && helpTopic.tips.length > 0) {
      formatted += `**Tips:**\n`;
      for (const tip of helpTopic.tips) {
        formatted += `  💡 ${tip}\n`;
      }
      formatted += `\n`;
    }
    
    if (helpTopic.relatedTopics && helpTopic.relatedTopics.length > 0) {
      formatted += `**Related Topics:** ${helpTopic.relatedTopics.join(', ')}\n`;
    }
    
    return formatted;
  }

  /**
   * Get quick reference for a command
   */
  getQuickReference(command: string): string {
    const examples = this.getExamples(command);
    
    if (examples.length === 0) {
      return `No quick reference available for: ${command}`;
    }
    
    let reference = `⚡ **Quick Reference: ${command}**\n\n`;
    for (const example of examples) {
      reference += `• ${example.description}\n  \`${example.example}\`\n\n`;
    }
    
    return reference;
  }
}

// Made with Bob
