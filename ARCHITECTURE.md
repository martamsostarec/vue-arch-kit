# Architecture Guidelines

This project follows a **feature-first architecture** pattern optimized for Vue 3 applications.

## Directory Structure

```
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
```

## Import Boundaries

The architecture enforces strict import boundaries:

| Layer | Can Import From |
|-------|-----------------|
| `pages/*` | features, entities, shared |
| `features/*` | entities, shared |
| `entities/*` | shared only |
| `shared/*` | nothing from above |

### Examples

✅ **Correct imports:**
```typescript
// In pages/plants/PlantsPage.vue
import { usePlantsStore } from '@/features/plants';
import { PlantCard } from '@/entities/plant';
import { AppButton } from '@/shared/ui/AppButton.vue';
```

❌ **Incorrect imports:**
```typescript
// In features/plants/ui/PlantsList.vue
import { PlantsPage } from '@/pages/plants';  // ❌ Feature cannot import from pages

// In shared/ui/AppButton.vue
import { usePlantsStore } from '@/features/plants';  // ❌ Shared cannot import features
```

## Smart vs Dumb Components

### Smart Components (Container)
Located in `pages/` or as feature orchestrators.

**Responsibilities:**
- Route parameter handling
- Store interactions
- Data fetching orchestration
- Event handling from child components
- Computing view models from store state

```vue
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
```

### Dumb Components (Presentational)
Located in `features/*/ui/` or `entities/*/ui/`.

**Responsibilities:**
- Display data via props
- Emit events to parent
- Purely presentational logic
- NO store, router, or HTTP imports

```vue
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
```

## Feature Structure

Each feature follows this pattern:

```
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
```

### Public API (index.ts)

Each feature/entity exposes a minimal public surface:

```typescript
// features/plants/index.ts

// Store
export { usePlantsStore } from './model/plants.store';

// Types (re-export)
export type { Plant, PlantFilters } from './model/plants.types';

// UI Components
export { default as PlantsList } from './ui/PlantsList.vue';
export { default as PlantsFilters } from './ui/PlantsFilters.vue';
```

## Pinia Store Pattern

Stores use the Composition API style with:
- **State**: Reactive refs for data
- **Getters**: Computed values derived from state
- **Actions**: Async operations with stale request handling

```typescript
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
```

## CLI Commands

Generate features quickly:

```bash
# Full feature with all components
vue-arch-kit feature garden plants --entity Plant --route /plants --with-ui list,filters --crud

# Add a component
vue-arch-kit ui features/plants PlantsToolbar --dumb

# Add a route
vue-arch-kit route plants-detail "/plants/:id"
```

## ESLint Enforcement

Import boundaries are enforced via ESLint. See `.eslintrc.boundaries.cjs` for configuration.

Install required plugins:
```bash
npm install -D eslint-plugin-import eslint-plugin-boundaries
```

Extend your ESLint config:
```javascript
// .eslintrc.cjs
module.exports = {
  extends: ['./.eslintrc.boundaries.cjs'],
  // ... your other config
};
```
