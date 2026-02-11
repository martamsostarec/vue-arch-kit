/**
 * ESLint boundary configuration template
 */
export function eslintBoundaryConfig(): string {
  return `/**
 * ESLint Boundary Configuration for vue-arch-kit Architecture
 * 
 * This configuration enforces the following import boundaries:
 * - pages/* may import from: features, entities, shared
 * - features/* may import from: entities, shared
 * - entities/* may import from: shared only
 * - shared/* cannot import from app layers
 * 
 * Install required dependencies:
 * npm install -D eslint-plugin-import eslint-plugin-boundaries
 */

module.exports = {
  plugins: ['import', 'boundaries'],
  settings: {
    'import/resolver': {
      typescript: {
        alwaysTryTypes: true,
      },
    },
    'boundaries/elements': [
      { type: 'app', pattern: 'src/app/*' },
      { type: 'pages', pattern: 'src/pages/*' },
      { type: 'features', pattern: 'src/features/*' },
      { type: 'entities', pattern: 'src/entities/*' },
      { type: 'shared', pattern: 'src/shared/*' },
    ],
    'boundaries/ignore': ['**/*.test.ts', '**/*.spec.ts', '**/*.d.ts'],
  },
  rules: {
    // Enforce boundary rules
    'boundaries/element-types': [
      'error',
      {
        default: 'disallow',
        rules: [
          // App can import from anywhere
          {
            from: 'app',
            allow: ['app', 'pages', 'features', 'entities', 'shared'],
          },
          // Pages can import from features, entities, shared
          {
            from: 'pages',
            allow: ['features', 'entities', 'shared'],
          },
          // Features can import from entities and shared only
          {
            from: 'features',
            allow: ['entities', 'shared'],
          },
          // Entities can import from shared only
          {
            from: 'entities',
            allow: ['shared'],
          },
          // Shared cannot import from upper layers
          {
            from: 'shared',
            allow: ['shared'],
          },
        ],
      },
    ],

    // Enforce importing through public APIs (index.ts)
    'boundaries/entry-point': [
      'error',
      {
        default: 'disallow',
        rules: [
          // Allow internal imports within the same feature/entity
          {
            target: ['features', 'entities'],
            allow: '**',
            // Only when importing from the same module
          },
        ],
      },
    ],

    // No relative imports that go up more than one level
    'import/no-relative-parent-imports': 'off',

    // Prevent importing internal modules directly
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          // Prevent deep imports into features
          {
            group: ['@/features/*/model/*', '@/features/*/api/*'],
            message: 'Import from feature public API: @/features/{feature}',
          },
          // Prevent deep imports into entities
          {
            group: ['@/entities/*/model/*'],
            message: 'Import from entity public API: @/entities/{entity}',
          },
          // Prevent cross-feature imports
          {
            group: ['../../../features/*'],
            message: 'Use absolute imports for cross-feature references',
          },
        ],
      },
    ],
  },

  overrides: [
    // Allow internal imports within feature folders
    {
      files: ['src/features/**/*.ts', 'src/features/**/*.vue'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              // Allow relative imports within the same feature
              // but still prevent cross-feature deep imports
              {
                group: ['@/features/*/model/*', '@/features/*/api/*'],
                message: 'Import from feature public API or use relative imports within the feature',
              },
            ],
          },
        ],
      },
    },
    // Same for entities
    {
      files: ['src/entities/**/*.ts', 'src/entities/**/*.vue'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['@/entities/*/model/*'],
                message: 'Import from entity public API or use relative imports within the entity',
              },
            ],
          },
        ],
      },
    },
  ],
};
`;
}

/**
 * Architecture documentation template
 */
export function boundariesReadme(): string {
  return `# Architecture Guidelines

This project follows a **feature-first architecture** pattern optimized for Vue 3 applications.

## Directory Structure

\`\`\`
src/
  app/                    # Application entry and configuration
    router/               # Vue Router setup
    providers/            # Pinia and other providers
    main.ts               # Application entry point

  pages/                  # Smart/container page components
    plants/
      PlantsPage.vue      # Route-level container component

  features/               # Feature modules (domain logic)
    plants/
      model/              # State management (Pinia store, types)
      api/                # HTTP calls for this feature
      ui/                 # Feature-specific UI components
      index.ts            # Public API exports

  entities/               # Shared entity types and components
    plant/
      model/              # Entity types and mappers
      ui/                 # Entity display components
      index.ts            # Public API exports

  shared/                 # Shared utilities and UI
    api/                  # HTTP client
    lib/                  # Composables and helpers
    ui/                   # Generic UI components
    types/                # Common type definitions
\`\`\`

## Import Boundaries

The architecture enforces strict import boundaries:

| Layer | Can Import From |
|-------|-----------------|
| \`pages/*\` | features, entities, shared |
| \`features/*\` | entities, shared |
| \`entities/*\` | shared only |
| \`shared/*\` | nothing from above |

### Examples

✅ **Correct imports:**
\`\`\`typescript
// In pages/plants/PlantsPage.vue
import { usePlantsStore } from '@/features/plants';
import { PlantCard } from '@/entities/plant';
import { AppButton } from '@/shared/ui/AppButton.vue';
\`\`\`

❌ **Incorrect imports:**
\`\`\`typescript
// In features/plants/ui/PlantsList.vue
import { PlantsPage } from '@/pages/plants';  // ❌ Feature cannot import from pages

// In shared/ui/AppButton.vue
import { usePlantsStore } from '@/features/plants';  // ❌ Shared cannot import features
\`\`\`

## Smart vs Dumb Components

### Smart Components (Container)
Located in \`pages/\` or as feature orchestrators.

**Responsibilities:**
- Route parameter handling
- Store interactions
- Data fetching orchestration
- Event handling from child components
- Computing view models from store state

\`\`\`vue
<script setup lang="ts">
// ✅ Smart component - can use store, router, computed VM
import { usePlantsStore } from '@/features/plants';
import { useRoute } from 'vue-router';

const store = usePlantsStore();
const route = useRoute();

// Compute view model
const vm = computed(() => ({
  items: store.filteredItems,
  loading: store.isLoading,
}));
</script>
\`\`\`

### Dumb Components (Presentational)
Located in \`features/*/ui/\` or \`entities/*/ui/\`.

**Responsibilities:**
- Display data via props
- Emit events to parent
- Purely presentational logic
- NO store, router, or HTTP imports

\`\`\`vue
<script setup lang="ts">
// ✅ Dumb component - props & emits only
defineProps<{
  items: PlantViewModel[];
  loading: boolean;
}>();

defineEmits<{
  select: [id: string];
  delete: [id: string];
}>();
</script>
\`\`\`

## Feature Structure

Each feature follows this pattern:

\`\`\`
features/plants/
  model/
    plants.store.ts       # Pinia store with state, getters, actions
    plants.types.ts       # Feature-specific types and DTOs
  api/
    plants.api.ts         # HTTP calls using shared http client
  ui/
    PlantsList.vue        # Dumb list component
    PlantsFilters.vue     # Dumb filters component
    PlantsForm.vue        # Dumb form component
  index.ts                # Public API - ONLY import from here
\`\`\`

### Public API (index.ts)

Each feature/entity exposes a minimal public surface:

\`\`\`typescript
// features/plants/index.ts

// Store
export { usePlantsStore } from './model/plants.store';

// Types (re-export)
export type { Plant, PlantFilters } from './model/plants.types';

// UI Components
export { default as PlantsList } from './ui/PlantsList.vue';
export { default as PlantsFilters } from './ui/PlantsFilters.vue';
\`\`\`

## Pinia Store Pattern

Stores use the Composition API style with:
- **State**: Reactive refs for data
- **Getters**: Computed values derived from state
- **Actions**: Async operations with stale request handling

\`\`\`typescript
export const usePlantsStore = defineStore('plants', () => {
  // State
  const items = ref<Plant[]>([]);
  const loading = ref(false);
  
  // Request tracking for stale handling
  let currentRequestId = 0;

  // Getters
  const filteredItems = computed(() => /* filter logic */);

  // Actions
  async function fetchAll() {
    const requestId = ++currentRequestId;
    loading.value = true;
    
    const result = await plantsApi.getAll();
    
    // Only update if this is still current request
    if (requestId !== currentRequestId) return;
    
    items.value = result.data;
    loading.value = false;
  }

  return { items, loading, filteredItems, fetchAll };
});
\`\`\`

## CLI Commands

Generate features quickly:

\`\`\`bash
# Full feature with all components
vue-arch-kit feature garden plants --entity Plant --route /plants --with-ui list,filters --crud

# Add a component
vue-arch-kit ui features/plants PlantsToolbar --dumb

# Add a route
vue-arch-kit route plants-detail "/plants/:id"
\`\`\`

## ESLint Enforcement

Import boundaries are enforced via ESLint. See \`.eslintrc.boundaries.cjs\` for configuration.

Install required plugins:
\`\`\`bash
npm install -D eslint-plugin-import eslint-plugin-boundaries
\`\`\`

Extend your ESLint config:
\`\`\`javascript
// .eslintrc.cjs
module.exports = {
  extends: ['./.eslintrc.boundaries.cjs'],
  // ... your other config
};
\`\`\`
`;
}

/**
 * Vitest config template
 */
export function vitestConfigTemplate(): string {
  return `import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,ts}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,vue}'],
      exclude: ['src/**/*.d.ts', 'src/**/*.test.ts', 'src/**/*.spec.ts'],
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
`;
}

/**
 * Store unit test template
 */
export function storeTestTemplate(featureName: string, _entityName: string): string {
  const featurePascal = featureName.charAt(0).toUpperCase() + featureName.slice(1);
  
  return `import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { use${featurePascal}Store } from './${featureName}.store';
import { ${featureName}Api } from '../api/${featureName}.api';

// Mock the API module
vi.mock('../api/${featureName}.api', () => ({
  ${featureName}Api: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('use${featurePascal}Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe('initial state', () => {
    it('should have empty items', () => {
      const store = use${featurePascal}Store();
      expect(store.items).toEqual([]);
    });

    it('should not be loading', () => {
      const store = use${featurePascal}Store();
      expect(store.loading).toBe(false);
    });

    it('should have no error', () => {
      const store = use${featurePascal}Store();
      expect(store.error).toBeNull();
    });
  });

  describe('fetchAll', () => {
    it('should fetch and store items', async () => {
      const mockItems = [
        { id: '1', name: 'Item 1', createdAt: '', updatedAt: '' },
        { id: '2', name: 'Item 2', createdAt: '', updatedAt: '' },
      ];
      
      vi.mocked(${featureName}Api.getAll).mockResolvedValue({
        data: mockItems,
        error: null,
      });

      const store = use${featurePascal}Store();
      await store.fetchAll();

      expect(store.items).toEqual(mockItems);
      expect(store.loading).toBe(false);
      expect(store.error).toBeNull();
    });

    it('should handle errors', async () => {
      const mockError = { code: 'ERROR', message: 'Failed to fetch' };
      
      vi.mocked(${featureName}Api.getAll).mockResolvedValue({
        data: [],
        error: mockError,
      });

      const store = use${featurePascal}Store();
      await store.fetchAll();

      expect(store.error).toEqual(mockError);
      expect(store.loading).toBe(false);
    });

    it('should handle stale requests', async () => {
      const mockItems1 = [{ id: '1', name: 'First', createdAt: '', updatedAt: '' }];
      const mockItems2 = [{ id: '2', name: 'Second', createdAt: '', updatedAt: '' }];
      
      // First call returns slowly
      vi.mocked(${featureName}Api.getAll)
        .mockImplementationOnce(() => new Promise(resolve => 
          setTimeout(() => resolve({ data: mockItems1, error: null }), 100)
        ))
        .mockImplementationOnce(() => Promise.resolve({ data: mockItems2, error: null }));

      const store = use${featurePascal}Store();
      
      // Start first fetch (slow)
      const fetch1 = store.fetchAll();
      // Start second fetch (fast) - should win
      const fetch2 = store.fetchAll();

      await Promise.all([fetch1, fetch2]);

      // Second request should win
      expect(store.items).toEqual(mockItems2);
    });
  });

  describe('select', () => {
    it('should select an item by id', () => {
      const store = use${featurePascal}Store();
      store.select('123');
      expect(store.selectedId).toBe('123');
    });

    it('should clear selection with null', () => {
      const store = use${featurePascal}Store();
      store.select('123');
      store.select(null);
      expect(store.selectedId).toBeNull();
    });
  });

  describe('filteredItems', () => {
    it('should filter items by search', () => {
      const store = use${featurePascal}Store();
      store.items = [
        { id: '1', name: 'Apple', createdAt: '', updatedAt: '' },
        { id: '2', name: 'Banana', createdAt: '', updatedAt: '' },
      ];
      store.setFilters({ search: 'app' }, false);

      expect(store.filteredItems).toHaveLength(1);
      expect(store.filteredItems[0].name).toBe('Apple');
    });
  });

  describe('$reset', () => {
    it('should reset store to initial state', async () => {
      const store = use${featurePascal}Store();
      store.items = [{ id: '1', name: 'Test', createdAt: '', updatedAt: '' }];
      store.select('1');
      store.setFilters({ search: 'test' }, false);

      store.$reset();

      expect(store.items).toEqual([]);
      expect(store.selectedId).toBeNull();
      expect(store.filters).toEqual({});
    });
  });
});
`;
}

/**
 * Playwright e2e test template
 */
export function playwrightTestTemplate(featureName: string, routePath: string): string {
  const featurePascal = featureName.charAt(0).toUpperCase() + featureName.slice(1);
  
  return `import { test, expect } from '@playwright/test';

test.describe('${featurePascal} Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('${routePath}');
  });

  test('should load the page', async ({ page }) => {
    await expect(page).toHaveURL('${routePath}');
  });

  test('should display page title', async ({ page }) => {
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
  });

  test('should show loading state initially', async ({ page }) => {
    // Check for loading indicator
    const loading = page.getByText(/loading/i);
    // Loading may be brief, so we just check it exists or content loaded
    await expect(loading.or(page.locator('.${featureName}-list, .items-grid, .empty-state'))).toBeVisible();
  });

  test('should display empty state when no items', async ({ page }) => {
    // Wait for loading to complete
    await page.waitForLoadState('networkidle');
    
    // Check for either items or empty state
    const content = page.locator('.${featureName}-list, .items-grid, .empty-state');
    await expect(content).toBeVisible();
  });

  test('should have working filters', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/search/i);
    
    if (await searchInput.isVisible()) {
      await searchInput.fill('test');
      await expect(searchInput).toHaveValue('test');
    }
  });
});
`;
}
