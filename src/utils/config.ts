import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// When compiled, this file is at dist/utils/config.js
// So we need to go up 2 levels to reach project root
const PROJECT_ROOT = path.resolve(__dirname, '../..');

export interface ProjectRules {
  sessionManagement: any;
  filePaths: any;
  errorHandling: any;
  userVisibility: any;
  safety: any;
}

export interface ProjectSkills {
  skills: Array<{
    id: string;
    name: string;
    description: string;
    capabilities: string[];
    [key: string]: any;
  }>;
}

let rulesCache: ProjectRules | null = null;
let skillsCache: ProjectSkills | null = null;

export function loadRules(): ProjectRules {
  if (rulesCache) return rulesCache;
  
  try {
    const rulesPath = path.join(PROJECT_ROOT, 'config', 'rules.json');
    const rulesData = fs.readFileSync(rulesPath, 'utf-8');
    rulesCache = JSON.parse(rulesData);
    logger.info('Project rules loaded successfully');
    return rulesCache!;
  } catch (error) {
    logger.error('Failed to load project rules', error);
    throw new Error('Failed to load project rules');
  }
}

export function loadSkills(): ProjectSkills {
  if (skillsCache) return skillsCache;
  
  try {
    const skillsPath = path.join(PROJECT_ROOT, 'config', 'skills.json');
    const skillsData = fs.readFileSync(skillsPath, 'utf-8');
    skillsCache = JSON.parse(skillsData);
    logger.info('Project skills loaded successfully');
    return skillsCache!;
  } catch (error) {
    logger.error('Failed to load project skills', error);
    throw new Error('Failed to load project skills');
  }
}

export function getRule(path: string): any {
  const rules = loadRules();
  const parts = path.split('.');
  let current: any = rules;
  
  for (const part of parts) {
    if (current[part] === undefined) {
      throw new Error(`Rule not found: ${path}`);
    }
    current = current[part];
  }
  
  return current;
}

export function getSkill(skillId: string): any {
  const skills = loadSkills();
  const skill = skills.skills.find(s => s.id === skillId);
  
  if (!skill) {
    throw new Error(`Skill not found: ${skillId}`);
  }
  
  return skill;
}

// Made with Bob
