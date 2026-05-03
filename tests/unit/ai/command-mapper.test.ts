import { mapNaturalLanguageToCommand } from '../../../src/ai/command-mapper';

describe('Command Mapper', () => {
  test('should map exact phrases with high confidence', () => {
    const result = mapNaturalLanguageToCommand('show me active jobs');
    expect(result.command).toBe('WRKACTJOB');
    expect(result.confidence).toBeGreaterThan(0.9);
  });

  test('should handle variations', () => {
    const result = mapNaturalLanguageToCommand('display active jobs');
    expect(result.command).toBe('WRKACTJOB');
  });

  test('should extract parameters', () => {
    const result = mapNaturalLanguageToCommand('show jobs for user QSECOFR');
    expect(result.parameters?.user).toBe('QSECOFR');
  });

  test('should return low confidence for unknown phrases', () => {
    const result = mapNaturalLanguageToCommand('do something random');
    expect(result.confidence).toBeLessThan(0.5);
  });

  test('should map system status commands', () => {
    const result = mapNaturalLanguageToCommand('check system status');
    expect(result.command).toBe('WRKSYSSTS');
    expect(result.confidence).toBeGreaterThan(0.8);
  });

  test('should map disk space commands', () => {
    const result = mapNaturalLanguageToCommand('show disk space');
    expect(result.command).toBe('WRKDSKSTS');
  });

  test('should map message queue commands', () => {
    const result = mapNaturalLanguageToCommand('display error messages');
    expect(result.command).toBe('DSPMSG');
  });

  test('should handle case insensitivity', () => {
    const result = mapNaturalLanguageToCommand('SHOW ME ACTIVE JOBS');
    expect(result.command).toBe('WRKACTJOB');
  });

  test('should extract subsystem parameter', () => {
    const result = mapNaturalLanguageToCommand('show jobs in subsystem QINTER');
    expect(result.parameters?.subsystem).toBe('QINTER');
  });

  test('should handle multiple parameter extraction', () => {
    const result = mapNaturalLanguageToCommand('show jobs for user QSECOFR in subsystem QINTER');
    expect(result.parameters?.user).toBe('QSECOFR');
    expect(result.parameters?.subsystem).toBe('QINTER');
  });
});

// Made with Bob
