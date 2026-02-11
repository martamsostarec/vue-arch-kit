import path from 'node:path';
import chalk from 'chalk';
import ora from 'ora';
/* eslint-disable sonarjs/cognitive-complexity */
import {
  getSrcDir,
  fileExists,
  readFile,
  patchFile,
  toPascalCase,
  toCamelCase,
  logSection,
  logSuccess,
  logError,
  logInfo,
} from '../utils/files.js';

interface RouteOptions {
  component?: string;
  child?: boolean;
  parent?: string;
}

/**
 * Add a lazy-loaded route
 */
export async function routeCommand(
  name: string,
  routePath: string,
  options: RouteOptions
): Promise<void> {
  const spinner = ora('Adding route...').start();

  try {
    const srcDir = getSrcDir();
    const routeName = toCamelCase(name);
    const routeNamePascal = toPascalCase(name);
    
    // Determine component path
    let componentPath: string;
    if (options.component) {
      componentPath = options.component.startsWith('@/')
        ? options.component
        : `@/${options.component}`;
    } else {
      // Try to infer from route name
      componentPath = `@/pages/${routeName}/${routeNamePascal}Page.vue`;
    }

    spinner.stop();
    console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════════╗
║                   vue-arch-kit route                          ║
║             Adding: ${routePath.padEnd(32)}      ║
╚═══════════════════════════════════════════════════════════════╝
`));

    logSection('Registering route');

    const routerPath = path.join(srcDir, 'app/router/index.ts');
    
    if (!(await fileExists(routerPath))) {
      logError('Router file not found at src/app/router/index.ts');
      logInfo('Please run "vue-arch-kit init" first or create the router manually.');
      process.exit(1);
    }

    const routerContent = await readFile(routerPath);
    
    if (!routerContent) {
      logError('Could not read router file');
      process.exit(1);
    }

    // Check if route already exists
    if (routerContent.includes(`path: '${routePath}'`)) {
      logInfo('Route already exists');
      process.exit(0);
    }

    // Build route entry
    let routeEntry: string;
    
    if (options.child && options.parent) {
      // Child route - need to add to parent's children array
      routeEntry = `{
        path: '${routePath.replace(/^\//, '')}',
        name: '${routeName}',
        component: () => import('${componentPath}'),
      }`;
      
      // Find parent route and add child
      const parentPattern = new RegExp(
        String.raw`(name:\s*['"]` + options.parent + String.raw`['"][^}]*)(children:\s*\[)`,
        's'
      );
      
      if (parentPattern.test(routerContent)) {
        // Parent has children array, add to it
        const patched = await patchFile(routerPath, {
          search: parentPattern,
          insert: `$1children: [
        ${routeEntry},`,
          position: 'replace',
        });
        
        if (!patched) {
          logError('Could not add child route');
          process.exit(1);
        }
      } else {
        // Parent doesn't have children, add it
        const parentEndPattern = new RegExp(
          String.raw`(name:\s*['"]` + options.parent + String.raw`['"][^}]*)(},)`,
          's'
        );
        
        const patched = await patchFile(routerPath, {
          search: parentEndPattern,
          insert: `$1children: [
        ${routeEntry},
      ],
    },`,
          position: 'replace',
        });
        
        if (!patched) {
          logError(`Could not find parent route "${options.parent}"`);
          logInfo('Make sure the parent route exists and has a "name" property');
          process.exit(1);
        }
      }
    } else {
      // Top-level route
      routeEntry = `
  {
    path: '${routePath}',
    name: '${routeName}',
    component: () => import('${componentPath}'),
    meta: {
      title: '${routeNamePascal}',
    },
  },`;

      // Try to insert before the comment marker
      let patched = await patchFile(routerPath, {
        search: '// [ROUTE_INJECTION_POINT]',
        insert: routeEntry + '\n  ',
        position: 'before',
      });

      if (!patched) {
        // Try to insert before the closing bracket of routes array
        patched = await patchFile(routerPath, {
          search: /(\s*)\];\s*\n\s*export const router/,
          insert: routeEntry + '\n$1];\n\nexport const router',
          position: 'replace',
        });
      }

      if (!patched) {
        // Last resort - try to find any routes array
        patched = await patchFile(routerPath, {
          search: /(const routes[^=]*=\s*\[[^\]]*)(];)/s,
          insert: `$1${routeEntry}\n$2`,
          position: 'replace',
        });
      }

      if (!patched) {
        logError('Could not inject route into router file');
        logInfo('Please add the route manually:');
        console.log(chalk.cyan(routeEntry));
        process.exit(1);
      }
    }

    logSuccess(`Route "${routePath}" added successfully!`);

    console.log(chalk.gray(`
Route configuration:
  Path: ${routePath}
  Name: ${routeName}
  Component: ${componentPath}
${options.child && options.parent ? `  Parent: ${options.parent}` : ''}

The route has been registered with lazy loading.
`));

  } catch (error) {
    spinner.fail('Route creation failed');
    logError(error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}
