import { aiContext } from '../../src/ai/ai-context';

describe('AI Integration Tests', () => {
  beforeAll(() => {
    // Initialize AI context
  });

  test('should process natural language and execute command', async () => {
    const mapping = aiContext.processNaturalLanguage('show me active jobs');
    expect(mapping.command).toBe('WRKACTJOB');
    
    // Simulate command execution
    const mockScreen = 'Work with Active Jobs...';
    const response = aiContext.formatResponse(mockScreen, mapping.command!);
    expect(response.length).toBeGreaterThan(0);
  });

  test('should provide suggestions after command execution', async () => {
    const mockScreen = 'Work with Active Jobs...';
    const suggestions = aiContext.getSuggestions(mockScreen, 'WRKACTJOB');
    expect(suggestions.length).toBeGreaterThan(0);
  });

  test('should execute multi-step workflow', async () => {
    const result = await aiContext.executeWorkflow('system_health_check');
    expect(result.success).toBeDefined();
    expect(result.results.length).toBeGreaterThan(0);
  });

  test('should handle complete scenario end-to-end', async () => {
    const result = await aiContext.handleScenario('system is slow');
    expect(result.success).toBeDefined();
    expect(result.response.length).toBeGreaterThan(0);
  });

  test('should chain natural language to workflow execution', async () => {
    const mapping = aiContext.processNaturalLanguage('run system health check');
    expect(mapping.tool).toBe('execute_workflow');
    expect(mapping.parameters?.workflow).toBe('system_health_check');
  });

  test('should provide help when requested', () => {
    const mapping = aiContext.processNaturalLanguage('help with system status');
    expect(mapping.tool).toBe('get_help');
    expect(mapping.parameters?.topic).toBe('system_status');
  });

  test('should handle parameter extraction in workflows', async () => {
    const mapping = aiContext.processNaturalLanguage('find jobs for user QSECOFR');
    expect(mapping.parameters?.user).toBe('QSECOFR');
  });

  test('should format complex screen responses', () => {
    const mockScreen = `
      CPU: 85%
      Active Jobs: 234
      Disk: 67%
      QINTER: 45 jobs
      QBATCH: 89 jobs
    `;
    const response = aiContext.formatResponse(mockScreen, 'WRKSYSSTS');
    expect(response).toContain('📊');
    expect(response).toContain('CPU');
  });

  test('should suggest relevant next steps', () => {
    const mockScreen = 'CPU utilization: 95%';
    const suggestions = aiContext.getSuggestions(mockScreen, 'WRKSYSSTS');
    expect(suggestions.some(s => s.command === 'WRKACTJOB')).toBe(true);
  });

  test('should handle error scenarios intelligently', async () => {
    const result = await aiContext.handleScenario('I see error CPF1234');
    expect(result.success).toBeDefined();
    expect(result.actions.some(a => a.includes('DSPMSG'))).toBe(true);
  });
});

// Made with Bob
