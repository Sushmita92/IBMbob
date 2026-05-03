import { mapNaturalLanguageToCommand } from '../src/ai/command-mapper';
import { parseActiveJobs } from '../src/ai/response-formatter';
import { WorkflowEngine } from '../src/ai/workflow-engine';

describe('Error Scenario Tests', () => {
  test('should handle invalid commands gracefully', () => {
    const result = mapNaturalLanguageToCommand('invalid gibberish command');
    expect(result.confidence).toBeLessThan(0.5);
  });

  test('should handle malformed screen content', () => {
    const result = parseActiveJobs('malformed\ndata\nhere');
    expect(result.totalJobs).toBe(0);
  });

  test('should handle workflow execution failures', async () => {
    const engine = new WorkflowEngine();
    const result = await engine.executeWorkflow('nonexistent_workflow', {});
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  test('should handle missing parameters in workflows', async () => {
    const engine = new WorkflowEngine();
    const result = await engine.executeWorkflow('find_jobs_by_user', {});
    expect(result.success).toBe(false);
  });

  test('should handle empty input gracefully', () => {
    const result = mapNaturalLanguageToCommand('');
    expect(result.confidence).toBeLessThan(0.5);
  });

  test('should handle null/undefined input', () => {
    const result = mapNaturalLanguageToCommand(null as any);
    expect(result.confidence).toBe(0);
  });

  test('should handle very long input strings', () => {
    const longInput = 'show me active jobs '.repeat(100);
    const result = mapNaturalLanguageToCommand(longInput);
    expect(result).toBeDefined();
  });

  test('should handle special characters in input', () => {
    const result = mapNaturalLanguageToCommand('show me @#$% jobs');
    expect(result).toBeDefined();
  });

  test('should handle empty screen content in parsing', () => {
    const result = parseActiveJobs('');
    expect(result.totalJobs).toBe(0);
    expect(result.bySubsystem).toBeDefined();
  });

  test('should handle workflow with invalid parameters', async () => {
    const engine = new WorkflowEngine();
    const result = await engine.executeWorkflow('system_health_check', { invalid: 'param' });
    expect(result).toBeDefined();
  });

  test('should handle concurrent workflow executions', async () => {
    const engine = new WorkflowEngine();
    const promises = [
      engine.executeWorkflow('system_health_check', {}),
      engine.executeWorkflow('system_health_check', {}),
      engine.executeWorkflow('system_health_check', {})
    ];
    const results = await Promise.all(promises);
    expect(results.length).toBe(3);
  });

  test('should handle unicode characters in input', () => {
    const result = mapNaturalLanguageToCommand('显示活动作业');
    expect(result).toBeDefined();
  });

  test('should handle mixed case variations', () => {
    const result = mapNaturalLanguageToCommand('ShOw Me AcTiVe JoBs');
    expect(result.command).toBe('WRKACTJOB');
  });

  test('should handle typos in commands', () => {
    const result = mapNaturalLanguageToCommand('shwo me activ jbos');
    expect(result).toBeDefined();
  });
});

// Made with Bob
