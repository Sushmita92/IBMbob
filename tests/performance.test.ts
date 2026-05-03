import { mapNaturalLanguageToCommand } from '../src/ai/command-mapper';
import { formatScreenResponse } from '../src/ai/response-formatter';
import { suggestNextCommands } from '../src/ai/suggestion-engine';

describe('Performance Tests', () => {
  test('command mapping should complete in < 100ms', () => {
    const start = Date.now();
    mapNaturalLanguageToCommand('show me active jobs');
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(100);
  });

  test('response formatting should complete in < 200ms', () => {
    const mockScreen = 'Large screen content...'.repeat(100);
    const start = Date.now();
    formatScreenResponse(mockScreen, 'WRKACTJOB');
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(200);
  });

  test('suggestion generation should complete in < 150ms', () => {
    const mockScreen = 'Work with Active Jobs...';
    const start = Date.now();
    suggestNextCommands(mockScreen, 'WRKACTJOB');
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(150);
  });

  test('batch command mapping should be efficient', () => {
    const commands = [
      'show me active jobs',
      'check system status',
      'display disk space',
      'show error messages',
      'find jobs for user QSECOFR'
    ];
    
    const start = Date.now();
    commands.forEach(cmd => mapNaturalLanguageToCommand(cmd));
    const duration = Date.now() - start;
    
    expect(duration).toBeLessThan(500);
  });

  test('large screen content parsing should be efficient', () => {
    const largeScreen = `
      Job: QPADEV0001  User: QSECOFR  Number: 123456
      Status: ACTIVE
      CPU: 45.2%
    `.repeat(50);
    
    const start = Date.now();
    formatScreenResponse(largeScreen, 'WRKACTJOB');
    const duration = Date.now() - start;
    
    expect(duration).toBeLessThan(300);
  });

  test('multiple suggestion generations should be fast', () => {
    const screens = [
      'Work with Active Jobs',
      'System Status',
      'Disk Status',
      'Message Queue',
      'Subsystem Status'
    ];
    
    const start = Date.now();
    screens.forEach(screen => suggestNextCommands(screen));
    const duration = Date.now() - start;
    
    expect(duration).toBeLessThan(750);
  });

  test('command mapping with parameters should be fast', () => {
    const start = Date.now();
    mapNaturalLanguageToCommand('show jobs for user QSECOFR in subsystem QINTER');
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(100);
  });

  test('memory usage should be reasonable', () => {
    const initialMemory = process.memoryUsage().heapUsed;
    
    // Perform multiple operations
    for (let i = 0; i < 100; i++) {
      mapNaturalLanguageToCommand('show me active jobs');
      formatScreenResponse('test content', 'WRKACTJOB');
      suggestNextCommands('test screen', 'WRKACTJOB');
    }
    
    const finalMemory = process.memoryUsage().heapUsed;
    const memoryIncrease = (finalMemory - initialMemory) / 1024 / 1024; // MB
    
    expect(memoryIncrease).toBeLessThan(50); // Less than 50MB increase
  });

  test('concurrent operations should not degrade performance', async () => {
    const start = Date.now();
    
    const operations = Array(10).fill(null).map(() => 
      Promise.resolve(mapNaturalLanguageToCommand('show me active jobs'))
    );
    
    await Promise.all(operations);
    const duration = Date.now() - start;
    
    expect(duration).toBeLessThan(500);
  });

  test('repeated operations should maintain performance', () => {
    const durations: number[] = [];
    
    for (let i = 0; i < 10; i++) {
      const start = Date.now();
      mapNaturalLanguageToCommand('show me active jobs');
      durations.push(Date.now() - start);
    }
    
    const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
    expect(avgDuration).toBeLessThan(50);
  });
});

// Made with Bob
