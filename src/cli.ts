#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand, featureCommand, uiCommand, routeCommand } from './commands/index.js';

const program = new Command();

program
  .name('vue-arch-kit')
  .description('Vue 3 Feature Scaffolder with Best Practices + Architecture')
  .version('1.0.0');

// Init command - sets up base architecture
program
  .command('init')
  .description('Initialize vue-arch-kit architecture in a Vue 3 + Vite project')
  .option('--force', 'Overwrite existing files')
  .action(initCommand);

// Feature command - generates a complete feature
program
  .command('feature <domain> <name>')
  .description('Generate a complete feature with page, store, API, and UI components')
  .option('-e, --entity <name>', 'Entity name (singular, PascalCase)')
  .option('-r, --route <path>', 'Route path (e.g., /plants)')
  .option('-s, --with-store <type>', 'Store type (pinia)', 'pinia')
  .option('-u, --with-ui <components>', 'UI components to generate (comma-separated: list,filters,form,toolbar)')
  .option('--crud', 'Generate full CRUD operations')
  .option('--no-tests', 'Skip test file generation')
  .action(featureCommand);

// UI command - add a presentational component
program
  .command('ui <location> <name>')
  .description('Add a presentational (dumb) component')
  .option('-d, --dumb', 'Mark as dumb/presentational component (default)', true)
  .option('--smart', 'Generate a smart/container component instead')
  .option('-p, --props <props>', 'Component props (comma-separated: name:type)')
  .option('-e, --emits <emits>', 'Component emits (comma-separated: eventName:payloadType)')
  .action(uiCommand);

// Route command - add a lazy-loaded route
program
  .command('route <name> <path>')
  .description('Add a lazy-loaded route')
  .option('-c, --component <path>', 'Component path for the route')
  .option('--child', 'Add as a child route')
  .option('--parent <name>', 'Parent route name (for child routes)')
  .action(routeCommand);

// Parse arguments
program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════════╗
║                       vue-arch-kit                            ║
║           Vue 3 Feature Scaffolder + Architecture             ║
╚═══════════════════════════════════════════════════════════════╝
`));
  program.outputHelp();
}
