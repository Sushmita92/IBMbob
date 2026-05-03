/**
 * Type definitions for IBM i MCP Server
 */

export interface SessionConfig {
  name: string;
  displayName: string;
  sessionFile: string;
  defaultUsername?: string;
  defaultPassword?: string;
  description?: string;
  autoLogin?: boolean;
  timing?: {
    launchDelay?: number;
    windowFocusDelay?: number;
    keystrokeDelay?: number;
    loginDelay?: number;
  };
}

export interface SessionsConfig {
  sessions: SessionConfig[];
  defaultSession?: string;
}

export interface LaunchSessionResult {
  success: boolean;
  processId?: number;
  windowHandle?: number;
  message?: string;
  error?: string;
}

export interface SendKeysResult {
  success: boolean;
  message?: string;
  keys?: string;
  error?: string;
}

export interface PowerShellResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface CaptureScreenResult {
  success: boolean;
  path?: string;
  width?: number;
  height?: number;
  windowHandle?: number;
  message?: string;
  error?: string;
}

export interface ScreenField {
  row: number;
  col: number;
  length: number;
  value: string;
}

export interface CursorPosition {
  row: number;
  col: number;
}

export interface ScreenContent {
  title: string;
  content: string;
  cursor_position: CursorPosition;
  message_line: string;
  fields?: ScreenField[];
  screenshot?: string;
}

// Made with Bob
