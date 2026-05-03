import { suggestNextCommands } from '../../../src/ai/suggestion-engine';

describe('Suggestion Engine', () => {
  test('should suggest commands after WRKACTJOB', () => {
    const mockScreen = 'Work with Active Jobs';
    const suggestions = suggestNextCommands(mockScreen, 'WRKACTJOB');
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0]).toHaveProperty('command');
    expect(suggestions[0]).toHaveProperty('reason');
    expect(suggestions[0]).toHaveProperty('priority');
  });

  test('should prioritize suggestions correctly', () => {
    const mockScreen = 'Work with Active Jobs';
    const suggestions = suggestNextCommands(mockScreen, 'WRKACTJOB');
    expect(suggestions[0].priority).toBeGreaterThan(suggestions[1].priority);
  });

  test('should detect errors and suggest DSPMSG', () => {
    const mockScreen = 'CPF1234 Error occurred';
    const suggestions = suggestNextCommands(mockScreen);
    expect(suggestions.some(s => s.command === 'DSPMSG')).toBe(true);
  });

  test('should suggest system status after high CPU detection', () => {
    const mockScreen = 'CPU utilization: 95%';
    const suggestions = suggestNextCommands(mockScreen, 'WRKSYSSTS');
    expect(suggestions.some(s => s.command === 'WRKACTJOB')).toBe(true);
  });

  test('should suggest disk commands after WRKSYSSTS', () => {
    const mockScreen = 'System Status';
    const suggestions = suggestNextCommands(mockScreen, 'WRKSYSSTS');
    expect(suggestions.some(s => s.command === 'WRKDSKSTS')).toBe(true);
  });

  test('should limit number of suggestions', () => {
    const mockScreen = 'Work with Active Jobs';
    const suggestions = suggestNextCommands(mockScreen, 'WRKACTJOB');
    expect(suggestions.length).toBeLessThanOrEqual(5);
  });

  test('should provide meaningful reasons', () => {
    const mockScreen = 'Work with Active Jobs';
    const suggestions = suggestNextCommands(mockScreen, 'WRKACTJOB');
    suggestions.forEach(s => {
      expect(s.reason.length).toBeGreaterThan(10);
    });
  });

  test('should handle empty screen content', () => {
    const suggestions = suggestNextCommands('');
    expect(suggestions).toBeDefined();
    expect(Array.isArray(suggestions)).toBe(true);
  });

  test('should suggest job log after job selection', () => {
    const mockScreen = 'Job: QPADEV0001 selected';
    const suggestions = suggestNextCommands(mockScreen, 'WRKACTJOB');
    expect(suggestions.some(s => s.command === 'DSPJOBLOG')).toBe(true);
  });

  test('should suggest subsystem commands after WRKACTJOB', () => {
    const mockScreen = 'Work with Active Jobs - QINTER subsystem';
    const suggestions = suggestNextCommands(mockScreen, 'WRKACTJOB');
    expect(suggestions.some(s => s.command === 'WRKSBS')).toBe(true);
  });
});

// Made with Bob
