# vue-arch-kit

**Vue 3 Feature Scaffolder with Best Practices + Architecture**

A CLI generator for Vue 3 + Vite applications that scaffolds a complete, scalable feature-first architecture using Vue best practices.

## Features

- 🏗️ **Feature-first architecture** - Organized by domain, not by type
- 🎯 **Smart/Dumb components** - Clear separation between container and presentational components
- 🗃️ **Pinia stores** - Type-safe state management with stale request handling
- 🛣️ **Vue Router** - Lazy-loaded routes with auto-registration
- 📦 **TypeScript-first** - Full type safety and IntelliSense support
- 🔒 **Import boundaries** - ESLint rules to enforce architecture layers
- 🧪 **Test scaffolds** - Vitest unit tests + Playwright e2e (optional)

## Installation

```bash
# Install globally
npm install -g vue-arch-kit

# Or use npx
npx vue-arch-kit <command>
```

## Quick Start

### 1. Initialize a Vue project with the architecture

```bash
# In an existing Vue 3 + Vite project
vue-arch-kit init
```

This creates:
- `src/app/` - Application entry, router, providers
- `src/pages/` - Smart/container page components
- `src/features/` - Feature modules
- `src/entities/` - Shared entity types and components
- `src/shared/` - Shared utilities, types, UI components

### 2. Generate a complete feature

```bash
vue-arch-kit feature garden plants \
  --entity Plant \
  --route /plants \
  --with-ui list,filters \
  --crud
```

This generates:
- Feature store with typed state, getters, and async actions
- API layer with shared HTTP client
- Dumb UI components (list, filters)
- Smart page component
- Entity types and card component
- Auto-registered lazy route

## CLI Commands

### `vue-arch-kit init`

Initialize the architecture in an existing Vue 3 project.

```bash
vue-arch-kit init [--force]
```

Options:
- `--force` - Overwrite existing files

### `vue-arch-kit feature <domain> <name>`

Generate a complete feature with all components.

```bash
vue-arch-kit feature garden plants \
  --entity Plant \
  --route /plants \
  --with-store pinia \
  --with-ui list,filters,form,toolbar \
  --crud \
  --no-tests
```

Options:
- `-e, --entity <name>` - Entity name (singular, PascalCase)
- `-r, --route <path>` - Route path (e.g., /plants)
- `-s, --with-store <type>` - Store type (default: pinia)
- `-u, --with-ui <components>` - UI components (comma-separated: list, filters, form, toolbar)
- `--crud` - Generate full CRUD operations
- `--no-tests` - Skip test file generation

### `vue-arch-kit ui <location> <name>`

Add a presentational or container component.

```bash
# Dumb component (default)
vue-arch-kit ui features/plants PlantsToolbar --dumb

# Smart component
vue-arch-kit ui pages/plants PlantDetailPage --smart

# With props and emits
vue-arch-kit ui features/plants PlantCard \
  --props "plant:Plant,selected:boolean?" \
  --emits "click:void,delete:string"
```

Options:
- `-d, --dumb` - Mark as dumb/presentational (default)
- `--smart` - Generate a smart/container component
- `-p, --props <props>` - Props (format: `name:type,name:type?`)
- `-e, --emits <emits>` - Emits (format: `eventName:payloadType`)

### `vue-arch-kit route <name> <path>`

Add a lazy-loaded route to the router.

```bash
# Top-level route
vue-arch-kit route plants "/plants"

# With custom component
vue-arch-kit route plant-detail "/plants/:id" \
  --component "pages/plants/PlantDetailPage.vue"

# Child route
vue-arch-kit route plant-detail ":id" \
  --child \
  --parent plants
```

Options:
- `-c, --component <path>` - Component path for the route
- `--child` - Add as a child route
- `--parent <name>` - Parent route name (for child routes)

## Architecture

### Directory Structure

```
src/
  app/
    router/
      index.ts                 # Root router configuration
    providers/
      pinia.ts                 # Pinia store setup
    main.ts                    # Application entry

  pages/
    plants/
      PlantsPage.vue           # Smart/container page

  features/
    plants/
      model/
        plants.store.ts        # Pinia store (feature state)
        plants.types.ts        # Feature types and DTOs
      api/
        plants.api.ts          # HTTP calls
      ui/
        PlantsFilters.vue      # Dumb component
        PlantsList.vue         # Dumb component
      index.ts                 # Public API exports

  entities/
    plant/
      model/
        plant.types.ts         # Entity types + mappers
      ui/
        PlantCard.vue          # Dumb entity component
      index.ts

  shared/
    api/
      http.ts                  # Typed HTTP client
    lib/
      useDebounce.ts           # Composables
      useAsyncState.ts
    ui/
      AppButton.vue            # Shared UI components
    types/
      common.ts                # Common types
```

### Import Boundaries

| Layer | Can Import From |
|-------|-----------------|
| `pages/*` | features, entities, shared |
| `features/*` | entities, shared |
| `entities/*` | shared only |
| `shared/*` | nothing from above |

### Smart vs Dumb Components

#### Smart Components (Container)
- Located in `pages/` 
- Import and use stores
- Handle routing and data fetching
- Pass props to dumb components
- Handle events from children

```vue
<script setup lang="ts">
import { usePlantsStore } from '@/features/plants';

const store = usePlantsStore();

const vm = computed(() => ({
  items: store.filteredItems,
  loading: store.isLoading,
}));
</script>
```

#### Dumb Components (Presentational)
- Located in `features/*/ui/` or `entities/*/ui/`
- NO store, router, or HTTP imports
- Only use `defineProps` and `defineEmits`
- Focus purely on presentation

```vue
<script setup lang="ts">
defineProps<{
  items: PlantViewModel[];
  loading: boolean;
}>();

defineEmits<{
  select: [id: string];
}>();
</script>
```

### Pinia Store Pattern

Stores use Composition API style with stale request handling:

```typescript
export const usePlantsStore = defineStore('plants', () => {
  // State
  const items = ref<Plant[]>([]);
  const loading = ref(false);
  
  // Track current request for stale handling
  let currentRequestId = 0;

  // Getters
  const filteredItems = computed(() => /* ... */);

  // Actions with stale handling
  async function fetchAll() {
    const requestId = ++currentRequestId;
    loading.value = true;
    
    const result = await plantsApi.getAll();
    
    // Only update if still current request
    if (requestId !== currentRequestId) return;
    
    items.value = result.data;
    loading.value = false;
  }

  return { items, loading, filteredItems, fetchAll };
});
```

### Public API Pattern

Each feature/entity exports through `index.ts`:

```typescript
// features/plants/index.ts
export { usePlantsStore } from './model/plants.store';
export type { Plant, PlantFilters } from './model/plants.types';
export { default as PlantsList } from './ui/PlantsList.vue';
```

Import only from the public API:
```typescript
// ✅ Correct
import { usePlantsStore, PlantsList } from '@/features/plants';

// ❌ Wrong - deep import
import { usePlantsStore } from '@/features/plants/model/plants.store';
```

## ESLint Boundary Enforcement

After running `vue-arch-kit init`, extend your ESLint config:

```javascript
// .eslintrc.cjs
module.exports = {
  extends: ['./.eslintrc.boundaries.cjs'],
  // ... your other config
};
```

Install required plugins:
```bash
npm install -D eslint-plugin-import eslint-plugin-boundaries
```

## Example: Generating a Garden Feature

```bash
# Initialize architecture
vue-arch-kit init

# Generate plants feature
vue-arch-kit feature garden plants \
  --entity Plant \
  --route /plants \
  --with-ui list,filters \
  --crud

# Add a toolbar component
vue-arch-kit ui features/plants PlantsToolbar --dumb

# Add a detail route
vue-arch-kit route plant-detail "/plants/:id"
```

Result:
```
src/
  features/
    plants/
      model/
        plants.store.ts
        plants.types.ts
        plants.store.test.ts
      api/
        plants.api.ts
      ui/
        PlantsList.vue
        PlantsFilters.vue
        PlantsToolbar.vue
      index.ts
  entities/
    plant/
      model/
        plant.types.ts
      ui/
        PlantCard.vue
      index.ts
  pages/
    plants/
      PlantsPage.vue
```

## Requirements

- Node.js >= 18.0.0
- Vue 3 + Vite project

## License

MIT
