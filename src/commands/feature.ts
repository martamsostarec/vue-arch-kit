import path from 'node:path';
import chalk from 'chalk';
import ora from 'ora';
/* eslint-disable sonarjs/cognitive-complexity */
import {
  getSrcDir,
  writeFile,
  fileExists,
  patchFile,
  readFile,
  toPascalCase,
  toCamelCase,
  toSingular,
  logSection,
  logSuccess,
  logError,
  logInfo,
} from '../utils/files.js';
import {
  featureStoreTemplate,
  featureTypesTemplate,
  featureApiTemplate,
  featureIndexTemplate,
  smartPageTemplate,
  dumbListTemplate,
  dumbFiltersTemplate,
  dumbFormTemplate,
  dumbToolbarTemplate,
  type FeatureConfig,
} from '../templates/feature.js';
import {
  entityTypesTemplate,
  entityCardTemplate,
  entityIndexTemplate,
} from '../templates/entity.js';
import {
  httpTemplate,
  commonTypesTemplate,
} from '../templates/shared.js';
import {
  storeTestTemplate,
  playwrightTestTemplate,
} from '../templates/eslint.js';

interface FeatureOptions {
  entity?: string;
  route?: string;
  withStore?: string;
  withUi?: string;
  crud?: boolean;
  tests?: boolean;
}

/**
 * Generate a complete feature with page, store, API, and UI components
 */
export async function featureCommand(
  domain: string,
  name: string,
  options: FeatureOptions
): Promise<void> {
  const spinner = ora('Generating feature...').start();

  try {
    const srcDir = getSrcDir();
    const featureName = toCamelCase(name);
    const featureNamePascal = toPascalCase(name);
    const entityName = options.entity || toPascalCase(toSingular(name));
    const entityNameCamel = toCamelCase(entityName);
    const routePath = options.route || `/${featureName}`;
    const withUi = options.withUi ? options.withUi.split(',').map(s => s.trim()) : ['list'];
    const crud = options.crud ?? false;
    const withTests = options.tests !== false;

    const config: FeatureConfig = {
      domain,
      name: featureName,
      entity: entityName,
      route: routePath,
      withUi,
      crud,
    };

    spinner.stop();
    console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════════╗
║                   vue-arch-kit feature                        ║
║               Generating: ${featureNamePascal.padEnd(27)}       ║
╚═══════════════════════════════════════════════════════════════╝
`));

    // Ensure shared infrastructure exists
    logSection('Checking shared infrastructure');

    const httpPath = path.join(srcDir, 'shared/api/http.ts');
    if (!(await fileExists(httpPath))) {
      logInfo('Creating shared HTTP client...');
      await writeFile(httpPath, httpTemplate());
    }

    const typesPath = path.join(srcDir, 'shared/types/common.ts');
    if (!(await fileExists(typesPath))) {
      logInfo('Creating common types...');
      await writeFile(typesPath, commonTypesTemplate());
    }

    // Generate feature structure
    logSection('Creating feature structure');

    const featureDir = path.join(srcDir, 'features', featureName);

    // Model: store + types
    await writeFile(
      path.join(featureDir, 'model', `${featureName}.store.ts`),
      featureStoreTemplate(config)
    );

    await writeFile(
      path.join(featureDir, 'model', `${featureName}.types.ts`),
      featureTypesTemplate(config)
    );

    // API
    await writeFile(
      path.join(featureDir, 'api', `${featureName}.api.ts`),
      featureApiTemplate(config)
    );

    // UI components
    logSection('Creating UI components');

    if (withUi.includes('list')) {
      await writeFile(
        path.join(featureDir, 'ui', `${featureNamePascal}List.vue`),
        dumbListTemplate(config)
      );
    }

    if (withUi.includes('filters')) {
      await writeFile(
        path.join(featureDir, 'ui', `${featureNamePascal}Filters.vue`),
        dumbFiltersTemplate(config)
      );
    }

    if (withUi.includes('form')) {
      await writeFile(
        path.join(featureDir, 'ui', `${featureNamePascal}Form.vue`),
        dumbFormTemplate(config)
      );
    }

    if (withUi.includes('toolbar')) {
      await writeFile(
        path.join(featureDir, 'ui', `${featureNamePascal}Toolbar.vue`),
        dumbToolbarTemplate(config)
      );
    }

    // Feature index (public API)
    await writeFile(
      path.join(featureDir, 'index.ts'),
      featureIndexTemplate(config)
    );

    // Generate entity
    logSection('Creating entity');

    const entityDir = path.join(srcDir, 'entities', entityNameCamel);

    await writeFile(
      path.join(entityDir, 'model', `${entityNameCamel}.types.ts`),
      entityTypesTemplate({ name: entityName })
    );

    await writeFile(
      path.join(entityDir, 'ui', `${entityName}Card.vue`),
      entityCardTemplate({ name: entityName })
    );

    await writeFile(
      path.join(entityDir, 'index.ts'),
      entityIndexTemplate({ name: entityName })
    );

    // Generate page (smart/container component)
    logSection('Creating page');

    const pageDir = path.join(srcDir, 'pages', featureName);
    await writeFile(
      path.join(pageDir, `${featureNamePascal}Page.vue`),
      smartPageTemplate(config)
    );

    // Register route
    logSection('Registering route');

    const routerPath = path.join(srcDir, 'app/router/index.ts');
    if (await fileExists(routerPath)) {
      const routerContent = await readFile(routerPath);
      
      if (routerContent && !routerContent.includes(`path: '${routePath}'`)) {
        const routeEntry = `
  {
    path: '${routePath}',
    name: '${featureName}',
    component: () => import('@/pages/${featureName}/${featureNamePascal}Page.vue'),
    meta: {
      title: '${featureNamePascal}',
    },
  },`;

        // Try to insert before the comment marker
        const patched = await patchFile(routerPath, {
          search: '// [ROUTE_INJECTION_POINT]',
          insert: routeEntry + '\n  ',
          position: 'before',
        });

        if (!patched) {
          // Try to insert before the closing bracket of routes array
          await patchFile(routerPath, {
            search: /\];\s*\n\s*export const router/,
            insert: routeEntry + '\n];\n\nexport const router',
            position: 'replace',
          });
        }
      } else {
        logInfo('Route already registered or router not found');
      }
    } else {
      logInfo('Router file not found - please register route manually');
    }

    // Generate tests if requested
    if (withTests) {
      logSection('Creating test files');

      // Store unit test
      await writeFile(
        path.join(featureDir, 'model', `${featureName}.store.test.ts`),
        storeTestTemplate(featureName, entityNameCamel)
      );

      // E2E test
      const e2eDir = path.join(srcDir, '..', 'e2e');
      await writeFile(
        path.join(e2eDir, `${featureName}.spec.ts`),
        playwrightTestTemplate(featureName, routePath)
      );
    }

    // Print success message
    logSuccess(`Feature "${featureNamePascal}" generated successfully!`);

    console.log(chalk.gray(`
Generated structure:
  src/
    features/${featureName}/
      model/
        ${featureName}.store.ts      # Pinia store
        ${featureName}.types.ts      # Types and DTOs${withTests ? `
        ${featureName}.store.test.ts # Unit tests` : ''}
      api/
        ${featureName}.api.ts        # API calls
      ui/
${withUi.map(ui => `        ${featureNamePascal}${toPascalCase(ui)}.vue`).join('\n')}
      index.ts                      # Public API

    entities/${entityNameCamel}/
      model/
        ${entityNameCamel}.types.ts
      ui/
        ${entityName}Card.vue
      index.ts

    pages/${featureName}/
      ${featureNamePascal}Page.vue   # Smart/container page

Route registered: ${routePath}

Next steps:
  1. Customize the entity type in entities/${entityNameCamel}/model/${entityNameCamel}.types.ts
  2. Update the store actions and API calls
  3. Add your feature-specific UI components
  4. Run the app: ${chalk.cyan('npm run dev')}
`));

  } catch (error) {
    spinner.fail('Feature generation failed');
    logError(error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}
