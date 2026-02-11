import path from 'node:path';
import chalk from 'chalk';
import ora from 'ora';
import {
  getSrcDir,
  writeFile,
  toPascalCase,
  toCamelCase,
  logSection,
  logSuccess,
  logError,
} from '../utils/files.js';

interface UiOptions {
  dumb?: boolean;
  smart?: boolean;
  props?: string;
  emits?: string;
}

interface PropDefinition {
  name: string;
  type: string;
  required: boolean;
}

interface EmitDefinition {
  name: string;
  payloadType: string;
}

/**
 * Parse props string into definitions
 * Format: "name:type,otherName:type?"
 */
function parseProps(propsStr?: string): PropDefinition[] {
  if (!propsStr) return [];
  
  return propsStr.split(',').map(prop => {
    const [name, typeWithOptional] = prop.trim().split(':');
    const required = !typeWithOptional?.endsWith('?');
    const type = typeWithOptional?.replace('?', '') || 'string';
    
    return { name: toCamelCase(name), type, required };
  });
}

/**
 * Parse emits string into definitions
 * Format: "eventName:payloadType,otherEvent:type"
 */
function parseEmits(emitsStr?: string): EmitDefinition[] {
  if (!emitsStr) return [];
  
  return emitsStr.split(',').map(emit => {
    const [name, payloadType] = emit.trim().split(':');
    return { name: toCamelCase(name), payloadType: payloadType || 'void' };
  });
}

/**
 * Generate props interface code
 */
function generatePropsInterface(props: PropDefinition[]): string {
  if (props.length === 0) return '';
  
  const propsCode = props.map(p => {
    const optional = p.required ? '' : '?';
    return `  ${p.name}${optional}: ${p.type};`;
  }).join('\n');
  
  return `export interface Props {
${propsCode}
}

`;
}

/**
 * Generate emits definition code
 */
function generateEmitsDefinition(emits: EmitDefinition[]): string {
  if (emits.length === 0) return '';
  
  const emitsCode = emits.map(e => {
    if (e.payloadType === 'void') {
      return `  ${e.name}: [];`;
    }
    return `  ${e.name}: [${e.payloadType}];`;
  }).join('\n');
  
  return `defineEmits<{
${emitsCode}
}>();`;
}

/**
 * Generate a dumb (presentational) component
 */
function generateDumbComponent(
  name: string,
  props: PropDefinition[],
  emits: EmitDefinition[],
  location: string
): string {
  const hasProps = props.length > 0;
  const hasEmits = emits.length > 0;
  
  const propsSetup = hasProps ? `
${generatePropsInterface(props)}
defineProps<Props>();
` : '';

  const emitsSetup = hasEmits ? `
${generateEmitsDefinition(emits)}
` : '';

  return `<script setup lang="ts">
/**
 * ${name}
 * 
 * Presentational (dumb) component:
 * - NO store imports
 * - NO router imports
 * - NO HTTP calls
 * - Only props and emits
 */
${propsSetup}${emitsSetup}
</script>

<template>
  <div class="${toCamelCase(name)}">
    <!-- ${name} content -->
    <slot />
  </div>
</template>

<style scoped>
.${toCamelCase(name)} {
  /* Component styles */
}
</style>
`;
}

/**
 * Generate a smart (container) component
 */
function generateSmartComponent(
  name: string,
  props: PropDefinition[],
  emits: EmitDefinition[],
  location: string
): string {
  const hasProps = props.length > 0;
  const hasEmits = emits.length > 0;
  
  const propsSetup = hasProps ? `
${generatePropsInterface(props)}
const props = defineProps<Props>();
` : '';

  const emitsSetup = hasEmits ? `
const emit = ${generateEmitsDefinition(emits).replace('defineEmits', 'defineEmits')}
` : '';

  // Try to infer feature from location
  const parts = location.split('/');
  const featureIndex = parts.indexOf('features');
  const featureName = featureIndex !== -1 && parts[featureIndex + 1] ? parts[featureIndex + 1] : null;
  
  const storeImport = featureName 
    ? `import { use${toPascalCase(featureName)}Store } from '@/features/${featureName}';\n`
    : '';
  
  const storeSetup = featureName
    ? `
// Store
const store = use${toPascalCase(featureName)}Store();

// Computed view model
const vm = computed(() => ({
  // Map store state to view model
}));
`
    : '';

  return `<script setup lang="ts">
/**
 * ${name}
 * 
 * Smart/container component:
 * - Manages state via store
 * - Handles data fetching
 * - Passes props to child components
 * - Handles events from children
 */
import { computed, onMounted } from 'vue';
${storeImport}${propsSetup}${emitsSetup}${storeSetup}
// Lifecycle
onMounted(() => {
  // Initialize component
});
</script>

<template>
  <div class="${toCamelCase(name)}">
    <!-- ${name} content -->
    <slot />
  </div>
</template>

<style scoped>
.${toCamelCase(name)} {
  /* Component styles */
}
</style>
`;
}

/**
 * Add a presentational (dumb) or smart component
 */
export async function uiCommand(
  location: string,
  name: string,
  options: UiOptions
): Promise<void> {
  const spinner = ora('Creating component...').start();

  try {
    const srcDir = getSrcDir();
    const componentName = toPascalCase(name);
    const isSmart = options.smart === true;
    const isDumb = !isSmart;

    const props = parseProps(options.props);
    const emits = parseEmits(options.emits);

    // Determine file path
    let componentPath: string;
    
    if (location.startsWith('src/')) {
      componentPath = path.join(srcDir, '..', location, `${componentName}.vue`);
    } else if (location.startsWith('features/') || location.startsWith('entities/') || location.startsWith('shared/')) {
      componentPath = path.join(srcDir, location, 'ui', `${componentName}.vue`);
    } else {
      componentPath = path.join(srcDir, location, `${componentName}.vue`);
    }

    spinner.stop();
    console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════════╗
║                    vue-arch-kit ui                            ║
║            Creating: ${componentName.padEnd(30)}       ║
╚═══════════════════════════════════════════════════════════════╝
`));

    logSection(`Creating ${isDumb ? 'dumb' : 'smart'} component`);

    const content = isDumb
      ? generateDumbComponent(componentName, props, emits, location)
      : generateSmartComponent(componentName, props, emits, location);

    await writeFile(componentPath, content);

    logSuccess(`Component "${componentName}" created!`);

    console.log(chalk.gray(`
Component type: ${isDumb ? 'Presentational (dumb)' : 'Container (smart)'}
${props.length > 0 ? `Props: ${props.map(p => p.name).join(', ')}` : ''}
${emits.length > 0 ? `Emits: ${emits.map(e => e.name).join(', ')}` : ''}

${isDumb ? `
Remember: Dumb components should:
  - Use only props and emits
  - NOT import stores, router, or make HTTP calls
  - Focus on presentation only
` : `
Remember: Smart components can:
  - Import and use stores
  - Handle routing
  - Orchestrate data fetching
  - Pass data to child components
`}
`));

  } catch (error) {
    spinner.fail('Component creation failed');
    logError(error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}
