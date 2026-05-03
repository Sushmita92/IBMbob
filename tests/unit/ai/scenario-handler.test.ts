import { ScenarioHandler } from '../../../src/ai/scenario-handler';

describe('Scenario Handler', () => {
  let handler: ScenarioHandler;

  beforeEach(() => {
    handler = new ScenarioHandler();
  });

  test('should identify system_slow scenario', async () => {
    const result = await handler.handleScenario('system is running slow', {});
    expect(result.success).toBeDefined();
    expect(result.response).toContain('performance');
  });

  test('should identify find_user_jobs scenario', async () => {
    const result = await handler.handleScenario('show me jobs for user QSECOFR', {});
    expect(result.success).toBeDefined();
    expect(result.actions.length).toBeGreaterThan(0);
  });

  test('should handle unmatched scenarios', async () => {
    const result = await handler.handleScenario('random unmatched request', {});
    expect(result.success).toBe(false);
  });

  test('should identify disk_space scenario', async () => {
    const result = await handler.handleScenario('check disk space', {});
    expect(result.success).toBeDefined();
    expect(result.actions.some(a => a.includes('WRKDSKSTS'))).toBe(true);
  });

  test('should identify error_investigation scenario', async () => {
    const result = await handler.handleScenario('investigate recent errors', {});
    expect(result.success).toBeDefined();
    expect(result.response).toContain('error');
  });

  test('should identify job_performance scenario', async () => {
    const result = await handler.handleScenario('why is job QPADEV0001 slow', {});
    expect(result.success).toBeDefined();
    expect(result.actions.length).toBeGreaterThan(0);
  });

  test('should provide actionable recommendations', async () => {
    const result = await handler.handleScenario('system is running slow', {});
    expect(result.actions.length).toBeGreaterThan(0);
    result.actions.forEach(action => {
      expect(action.length).toBeGreaterThan(0);
    });
  });

  test('should handle scenario with context', async () => {
    const result = await handler.handleScenario('check system', { previousCommand: 'WRKACTJOB' });
    expect(result.success).toBeDefined();
  });

  test('should identify subsystem_issues scenario', async () => {
    const result = await handler.handleScenario('QINTER subsystem has problems', {});
    expect(result.success).toBeDefined();
    expect(result.response).toContain('subsystem');
  });

  test('should provide detailed explanations', async () => {
    const result = await handler.handleScenario('system is running slow', {});
    expect(result.response.length).toBeGreaterThan(50);
  });
});

// Made with Bob
