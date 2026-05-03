import { HelpSystem } from '../../../src/ai/help-system';

describe('Help System', () => {
  let helpSystem: HelpSystem;

  beforeEach(() => {
    helpSystem = new HelpSystem();
  });

  test('should return help for valid topics', () => {
    const help = helpSystem.getHelp('system_status');
    expect(help).toContain('WRKSYSSTS');
    expect(help.length).toBeGreaterThan(0);
  });

  test('should return examples for commands', () => {
    const examples = helpSystem.getExamples('WRKACTJOB');
    expect(examples.length).toBeGreaterThan(0);
    expect(examples[0]).toHaveProperty('description');
    expect(examples[0]).toHaveProperty('example');
  });

  test('should handle unknown topics gracefully', () => {
    const help = helpSystem.getHelp('unknown_topic');
    expect(help).toContain('not found');
  });

  test('should provide help for job management', () => {
    const help = helpSystem.getHelp('job_management');
    expect(help).toContain('WRKACTJOB');
    expect(help.length).toBeGreaterThan(0);
  });

  test('should provide help for disk management', () => {
    const help = helpSystem.getHelp('disk_management');
    expect(help).toContain('WRKDSKSTS');
  });

  test('should provide help for error checking', () => {
    const help = helpSystem.getHelp('error_checking');
    expect(help).toContain('DSPMSG');
  });

  test('should list all available topics', () => {
    const topics = helpSystem.listTopics();
    expect(topics.length).toBeGreaterThan(0);
    expect(topics).toContain('system_status');
  });

  test('should provide command syntax help', () => {
    const syntax = helpSystem.getCommandSyntax('WRKACTJOB');
    expect(syntax).toContain('WRKACTJOB');
    expect(syntax.length).toBeGreaterThan(0);
  });

  test('should provide related commands', () => {
    const related = helpSystem.getRelatedCommands('WRKACTJOB');
    expect(related.length).toBeGreaterThan(0);
    expect(related).toContain('WRKSBS');
  });

  test('should search help content', () => {
    const results = helpSystem.searchHelp('active jobs');
    expect(results.length).toBeGreaterThan(0);
  });
});

// Made with Bob
