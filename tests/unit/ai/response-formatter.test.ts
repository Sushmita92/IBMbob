import { formatScreenResponse, parseActiveJobs, parseSystemStatus } from '../../../src/ai/response-formatter';

describe('Response Formatter', () => {
  test('should parse WRKACTJOB output', () => {
    const mockScreen = `
      QINTER    QSECOFR     123456
      QBATCH    QTMHHTTP    234567
      QINTER    user_id_pwd      345678
    `;
    const result = parseActiveJobs(mockScreen);
    expect(result.totalJobs).toBeGreaterThan(0);
    expect(result.bySubsystem).toHaveProperty('QINTER');
  });

  test('should parse WRKSYSSTS output', () => {
    const mockScreen = `
      CPU utilization: 45.2%
      Active jobs: 123
      Disk usage: 67%
    `;
    const result = parseSystemStatus(mockScreen);
    expect(result.cpuUsage).toBeGreaterThan(0);
    expect(result.activeJobs).toBeGreaterThan(0);
  });

  test('should format responses with insights', () => {
    const mockScreen = 'Sample screen content';
    const result = formatScreenResponse(mockScreen, 'WRKACTJOB');
    expect(result).toContain('📊');
    expect(result.length).toBeGreaterThan(0);
  });

  test('should handle empty screen content', () => {
    const result = formatScreenResponse('', 'WRKACTJOB');
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  test('should parse job details correctly', () => {
    const mockScreen = `
      Job: QPADEV0001  User: QSECOFR  Number: 123456
      Status: ACTIVE
      CPU: 45.2%
    `;
    const result = parseActiveJobs(mockScreen);
    expect(result.totalJobs).toBeGreaterThan(0);
  });

  test('should identify high CPU usage', () => {
    const mockScreen = 'CPU utilization: 95.5%';
    const result = parseSystemStatus(mockScreen);
    expect(result.cpuUsage).toBeGreaterThan(90);
  });

  test('should format error messages appropriately', () => {
    const mockScreen = 'CPF1234: Error occurred in program XYZ';
    const result = formatScreenResponse(mockScreen, 'DSPMSG');
    expect(result).toContain('⚠️');
  });

  test('should handle multi-line output', () => {
    const mockScreen = `Line 1
Line 2
Line 3
Line 4`;
    const result = formatScreenResponse(mockScreen, 'WRKACTJOB');
    expect(result.length).toBeGreaterThan(0);
  });
});

// Made with Bob
