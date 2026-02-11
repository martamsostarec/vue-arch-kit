import fs from 'fs-extra';
import path from 'node:path';
import chalk from 'chalk';

/**
 * Get the project root (current working directory)
 */
export function getProjectRoot(): string {
  return process.cwd();
}

/**
 * Get the src directory path
 */
export function getSrcDir(): string {
  return path.join(getProjectRoot(), 'src');
}

/**
 * Check if a file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create a directory if it doesn't exist
 */
export async function ensureDir(dirPath: string): Promise<void> {
  await fs.ensureDir(dirPath);
}

/**
 * Write content to a file, creating directories as needed
 */
export async function writeFile(filePath: string, content: string, force = false): Promise<boolean> {
  const exists = await fileExists(filePath);
  
  if (exists && !force) {
    console.log(chalk.yellow(`  ⚠ Skipped (exists): ${path.relative(getProjectRoot(), filePath)}`));
    return false;
  }

  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, 'utf-8');
  console.log(chalk.green(`  ✓ Created: ${path.relative(getProjectRoot(), filePath)}`));
  return true;
}

/**
 * Read a file's content
 */
export async function readFile(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch {
    return null;
  }
}

/**
 * Append content to a file or insert at a specific location
 */
export async function patchFile(
  filePath: string,
  options: {
    search?: string | RegExp;
    insert: string;
    position?: 'before' | 'after' | 'replace' | 'append';
  }
): Promise<boolean> {
  const content = await readFile(filePath);
  
  if (content === null) {
    console.log(chalk.red(`  ✗ File not found: ${filePath}`));
    return false;
  }

  let newContent: string;
  const { search, insert, position = 'after' } = options;

  if (!search) {
    // Append to end
    newContent = content + '\n' + insert;
  } else if (typeof search === 'string') {
    if (!content.includes(search)) {
      console.log(chalk.yellow(`  ⚠ Search string not found in: ${filePath}`));
      return false;
    }

    switch (position) {
      case 'before':
        newContent = content.replace(search, insert + search);
        break;
      case 'after':
        newContent = content.replace(search, search + insert);
        break;
      case 'replace':
        newContent = content.replace(search, insert);
        break;
      default:
        newContent = content + '\n' + insert;
    }
  } else {
    // RegExp search
    if (!search.test(content)) {
      console.log(chalk.yellow(`  ⚠ Pattern not found in: ${filePath}`));
      return false;
    }

    switch (position) {
      case 'before':
        newContent = content.replace(search, (match) => insert + match);
        break;
      case 'after':
        newContent = content.replace(search, (match) => match + insert);
        break;
      case 'replace':
        newContent = content.replace(search, insert);
        break;
      default:
        newContent = content + '\n' + insert;
    }
  }

  await fs.writeFile(filePath, newContent, 'utf-8');
  console.log(chalk.blue(`  ✓ Patched: ${path.relative(getProjectRoot(), filePath)}`));
  return true;
}

/**
 * Convert a string to PascalCase
 */
export function toPascalCase(str: string): string {
  return str
    .replaceAll(/[-_](.)/g, (_, char) => char.toUpperCase())
    .replaceAll(/^(.)/g, (_, char) => char.toUpperCase());
}

/**
 * Convert a string to camelCase
 */
export function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

/**
 * Convert a string to kebab-case
 */
export function toKebabCase(str: string): string {
  return str
    .replaceAll(/([a-z])([A-Z])/g, '$1-$2')
    .replaceAll(/[\s_]+/g, '-')
    .toLowerCase();
}

/**
 * Convert to singular form (basic)
 */
export function toSingular(str: string): string {
  if (str.endsWith('ies')) {
    return str.slice(0, -3) + 'y';
  }
  if (str.endsWith('es')) {
    return str.slice(0, -2);
  }
  if (str.endsWith('s')) {
    return str.slice(0, -1);
  }
  return str;
}

/**
 * Convert to plural form (basic)
 */
export function toPlural(str: string): string {
  if (str.endsWith('y')) {
    return str.slice(0, -1) + 'ies';
  }
  if (str.endsWith('s') || str.endsWith('x') || str.endsWith('ch') || str.endsWith('sh')) {
    return str + 'es';
  }
  return str + 's';
}

/**
 * Check if project has required Vue 3 setup
 */
export async function isVueProject(): Promise<boolean> {
  const packageJsonPath = path.join(getProjectRoot(), 'package.json');
  const content = await readFile(packageJsonPath);
  
  if (!content) return false;
  
  try {
    const pkg = JSON.parse(content);
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    return 'vue' in deps;
  } catch {
    return false;
  }
}

/**
 * Log a section header
 */
export function logSection(title: string): void {
  console.log(chalk.cyan(`\n▸ ${title}`));
}

/**
 * Log success message
 */
export function logSuccess(message: string): void {
  console.log(chalk.green(`\n✓ ${message}`));
}

/**
 * Log error message
 */
export function logError(message: string): void {
  console.log(chalk.red(`\n✗ ${message}`));
}

/**
 * Log info message
 */
export function logInfo(message: string): void {
  console.log(chalk.gray(`  ${message}`));
}
