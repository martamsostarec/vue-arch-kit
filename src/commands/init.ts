import path from 'node:path';
import chalk from 'chalk';
import ora from 'ora';
import {
  getSrcDir,
  writeFile,
  fileExists,
  isVueProject,
  logSection,
  logSuccess,
  logError,
  logInfo,
} from '../utils/files.js';
import {
  httpTemplate,
  commonTypesTemplate,
  useDebounceTemplate,
  useAsyncStateTemplate,
  appButtonTemplate,
  mainTemplate,
  appVueTemplate,
  routerIndexTemplate,
  piniaTemplate,
  homePageTemplate,
  eslintBoundaryConfig,
  boundariesReadme,
} from '../templates/index.js';

interface InitOptions {
  force?: boolean;
}

/**
 * Initialize vue-arch-kit architecture in a Vue 3 + Vite project
 */
export async function initCommand(options: InitOptions): Promise<void> {
  const spinner = ora('Initializing vue-arch-kit architecture...').start();

  try {
    // Validate project
    const isVue = await isVueProject();
    if (!isVue) {
      spinner.warn('No Vue project detected. Proceeding anyway...');
    }

    const srcDir = getSrcDir();
    const force = options.force ?? false;

    spinner.stop();
    console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════════╗
║                   vue-arch-kit init                           ║
║           Setting up feature-first architecture               ║
╚═══════════════════════════════════════════════════════════════╝
`));

    // Create directory structure
    logSection('Creating directory structure');

    const directories = [
      'app/router',
      'app/providers',
      'pages',
      'features',
      'entities',
      'shared/api',
      'shared/lib',
      'shared/ui',
      'shared/types',
    ];

    for (const dir of directories) {
      logInfo(`Creating ${dir}/`);
    }

    // Create shared files
    logSection('Creating shared utilities');

    await writeFile(
      path.join(srcDir, 'shared/api/http.ts'),
      httpTemplate(),
      force
    );

    await writeFile(
      path.join(srcDir, 'shared/types/common.ts'),
      commonTypesTemplate(),
      force
    );

    await writeFile(
      path.join(srcDir, 'shared/lib/useDebounce.ts'),
      useDebounceTemplate(),
      force
    );

    await writeFile(
      path.join(srcDir, 'shared/lib/useAsyncState.ts'),
      useAsyncStateTemplate(),
      force
    );

    await writeFile(
      path.join(srcDir, 'shared/ui/AppButton.vue'),
      appButtonTemplate(),
      force
    );

    // Create shared index
    await writeFile(
      path.join(srcDir, 'shared/index.ts'),
      `/**
 * Shared module public API
 */

// Types
export * from './types/common';

// API
export { http, HttpClient } from './api/http';

// Composables
export { useDebounce, useDebounceFn } from './lib/useDebounce';
export { useAsyncState, type UseAsyncStateReturn } from './lib/useAsyncState';

// UI Components
export { default as AppButton } from './ui/AppButton.vue';
`,
      force
    );

    // Create app entry
    logSection('Creating app structure');

    await writeFile(
      path.join(srcDir, 'app/router/index.ts'),
      routerIndexTemplate(),
      force
    );

    await writeFile(
      path.join(srcDir, 'app/providers/pinia.ts'),
      piniaTemplate(),
      force
    );

    // Check if main.ts exists
    const mainPath = path.join(srcDir, 'main.ts');
    const mainExists = await fileExists(mainPath);
    
    if (!mainExists || force) {
      await writeFile(mainPath, mainTemplate(), force);
    } else {
      logInfo('Skipping main.ts (exists) - please configure manually');
    }

    // Check if App.vue exists  
    const appVuePath = path.join(srcDir, 'App.vue');
    const appVueExists = await fileExists(appVuePath);
    
    if (!appVueExists || force) {
      await writeFile(appVuePath, appVueTemplate(), force);
    } else {
      logInfo('Skipping App.vue (exists) - please configure manually');
    }

    // Create home page
    logSection('Creating pages');

    await writeFile(
      path.join(srcDir, 'pages/HomePage.vue'),
      homePageTemplate(),
      force
    );

    // Create ESLint config
    logSection('Creating ESLint boundary configuration');

    await writeFile(
      path.join(getSrcDir(), '..', '.eslintrc.boundaries.cjs'),
      eslintBoundaryConfig(),
      force
    );

    // Create architecture documentation
    logSection('Creating documentation');

    await writeFile(
      path.join(getSrcDir(), '..', 'ARCHITECTURE.md'),
      boundariesReadme(),
      force
    );

    // Print success message
    logSuccess('vue-arch-kit initialized successfully!');

    console.log(chalk.gray(`
Next steps:
  1. Install dependencies: ${chalk.cyan('npm install')}
  2. Review ARCHITECTURE.md for guidelines
  3. Generate your first feature:
     ${chalk.cyan('vue-arch-kit feature garden plants --entity Plant --route /plants --with-ui list,filters --crud')}

Directory structure created:
  src/
    app/           # Application entry, router, providers
    pages/         # Smart/container page components
    features/      # Feature modules (domain logic)
    entities/      # Shared entity types and components
    shared/        # Shared utilities, types, UI components
`));

  } catch (error) {
    spinner.fail('Initialization failed');
    logError(error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}
