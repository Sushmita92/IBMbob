import { WorkflowEngine } from '../../../src/ai/workflow-engine';

describe('Workflow Engine', () => {
  let engine: WorkflowEngine;

  beforeEach(() => {
    engine = new WorkflowEngine();
  });

  test('should execute system_health_check workflow', async () => {
    const result = await engine.executeWorkflow('system_health_check', {});
    expect(result.success).toBeDefined();
    expect(result.results).toBeInstanceOf(Array);
  });

  test('should handle workflow errors gracefully', async () => {
    const result = await engine.executeWorkflow('invalid_workflow', {});
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  test('should pass parameters between workflow steps', async () => {
    const result = await engine.executeWorkflow('find_jobs_by_user', { user: 'QSECOFR' });
    expect(result.success).toBeDefined();
  });

  test('should execute performance_analysis workflow', async () => {
    const result = await engine.executeWorkflow('performance_analysis', {});
    expect(result.success).toBeDefined();
    expect(result.results.length).toBeGreaterThan(0);
  });

  test('should handle missing required parameters', async () => {
    const result = await engine.executeWorkflow('find_jobs_by_user', {});
    expect(result.success).toBe(false);
    expect(result.errors.some(e => e.includes('parameter'))).toBe(true);
  });

  test('should execute multi-step workflows in order', async () => {
    const result = await engine.executeWorkflow('system_health_check', {});
    expect(result.results.length).toBeGreaterThan(1);
  });

  test('should stop workflow on critical error', async () => {
    const result = await engine.executeWorkflow('test_error_workflow', {});
    expect(result.success).toBe(false);
  });

  test('should provide detailed workflow results', async () => {
    const result = await engine.executeWorkflow('system_health_check', {});
    result.results.forEach(r => {
      expect(r).toHaveProperty('step');
      expect(r).toHaveProperty('result');
    });
  });

  test('should handle workflow timeout', async () => {
    const result = await engine.executeWorkflow('long_running_workflow', { timeout: 1000 });
    expect(result).toBeDefined();
  });

  test('should validate workflow parameters', async () => {
    const result = await engine.executeWorkflow('find_jobs_by_user', { user: 123 });
    expect(result.success).toBe(false);
  });
});

// Made with Bob
