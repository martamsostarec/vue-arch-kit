import { toPascalCase, toCamelCase, toSingular } from '../utils/files.js';

export interface FeatureConfig {
  domain: string;
  name: string;
  entity: string;
  route: string;
  withUi: string[];
  crud: boolean;
}

/**
 * Get computed names for feature generation
 */
export function getFeatureNames(config: FeatureConfig) {
  // Use the name as-is for the feature (user provides plural form like "plants")
  const featureName = config.name;
  // Derive singular for entity if not explicitly provided
  const entityName = config.entity || toPascalCase(toSingular(config.name));
  
  return {
    // Feature names (plural form, e.g., "plants")
    featureName: featureName,
    featureNamePascal: toPascalCase(featureName),
    featureNameCamel: toCamelCase(featureName),
    
    // Entity names (singular form, e.g., "Plant")
    entityName: entityName,
    entityNamePascal: toPascalCase(entityName),
    entityNameCamel: toCamelCase(entityName),
    
    // Route
    routePath: config.route || `/${featureName}`,
  };
}

/**
 * Feature store template (Pinia)
 */
export function featureStoreTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal, featureNameCamel, entityNamePascal, entityNameCamel } = names;
  
  return `import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { ApiError } from '@/shared/types/common';
import type { ${entityNamePascal}, ${entityNamePascal}Filters, Create${entityNamePascal}Dto, Update${entityNamePascal}Dto } from './${featureNameCamel}.types';
import { ${featureNameCamel}Api } from '../api/${featureNameCamel}.api';

/**
 * ${featureNamePascal} feature store
 * 
 * Manages state for ${featureNameCamel} feature including:
 * - Items list with filtering
 * - Selection state
 * - Loading and error states
 * - CRUD operations with stale request handling
 */
export const use${featureNamePascal}Store = defineStore('${featureNameCamel}', () => {
  // ============================================
  // State
  // ============================================
  
  const items = ref<${entityNamePascal}[]>([]);
  const selectedId = ref<string | number | null>(null);
  const filters = ref<${entityNamePascal}Filters>({});
  const loading = ref(false);
  const error = ref<ApiError | null>(null);
  
  // Track current request to handle stale responses
  let currentRequestId = 0;

  // ============================================
  // Getters (computed)
  // ============================================
  
  /**
   * Filtered items based on current filters
   */
  const filteredItems = computed(() => {
    let result = [...items.value];
    
    // Apply search filter
    if (filters.value.search) {
      const search = filters.value.search.toLowerCase();
      result = result.filter(item => 
        item.name?.toLowerCase().includes(search)
      );
    }
    
    return result;
  });

  /**
   * Currently selected item
   */
  const selectedItem = computed(() => 
    items.value.find(item => item.id === selectedId.value) ?? null
  );

  /**
   * Statistics derived from items
   */
  const stats = computed(() => ({
    total: items.value.length,
    filtered: filteredItems.value.length,
  }));

  /**
   * Check if currently loading
   */
  const isLoading = computed(() => loading.value);

  /**
   * Check if has error
   */
  const hasError = computed(() => error.value !== null);

  // ============================================
  // Actions
  // ============================================

  /**
   * Fetch all ${featureNameCamel}
   */
  async function fetchAll(): Promise<void> {
    const requestId = ++currentRequestId;
    
    loading.value = true;
    error.value = null;

    const result = await ${featureNameCamel}Api.getAll(filters.value);
    
    // Only update state if this is still the current request
    if (requestId !== currentRequestId) return;

    if (result.error) {
      error.value = result.error;
      loading.value = false;
      return;
    }

    items.value = result.data;
    loading.value = false;
  }

  /**
   * Fetch single ${entityNameCamel} by ID
   */
  async function fetchById(id: string | number): Promise<${entityNamePascal} | null> {
    const requestId = ++currentRequestId;
    
    loading.value = true;
    error.value = null;

    const result = await ${featureNameCamel}Api.getById(id);
    
    if (requestId !== currentRequestId) return null;

    loading.value = false;

    if (result.error) {
      error.value = result.error;
      return null;
    }

    // Update item in list if exists
    const index = items.value.findIndex(item => item.id === id);
    if (index !== -1) {
      items.value[index] = result.data;
    }

    return result.data;
  }

  /**
   * Select a ${entityNameCamel}
   */
  function select(id: string | number | null): void {
    selectedId.value = id;
  }

  /**
   * Update filters and optionally refetch
   */
  function setFilters(newFilters: Partial<${entityNamePascal}Filters>, refetch = true): void {
    filters.value = { ...filters.value, ...newFilters };
    if (refetch) {
      fetchAll();
    }
  }

  /**
   * Clear all filters
   */
  function clearFilters(): void {
    filters.value = {};
    fetchAll();
  }
${config.crud ? `
  /**
   * Create new ${entityNameCamel}
   */
  async function create(data: Create${entityNamePascal}Dto): Promise<${entityNamePascal} | null> {
    loading.value = true;
    error.value = null;

    const result = await ${featureNameCamel}Api.create(data);
    
    loading.value = false;

    if (result.error) {
      error.value = result.error;
      return null;
    }

    // Add to items list
    items.value.push(result.data);
    return result.data;
  }

  /**
   * Update existing ${entityNameCamel}
   */
  async function update(id: string | number, data: Update${entityNamePascal}Dto): Promise<${entityNamePascal} | null> {
    loading.value = true;
    error.value = null;

    const result = await ${featureNameCamel}Api.update(id, data);
    
    loading.value = false;

    if (result.error) {
      error.value = result.error;
      return null;
    }

    // Update in items list
    const index = items.value.findIndex(item => item.id === id);
    if (index !== -1) {
      items.value[index] = result.data;
    }

    return result.data;
  }

  /**
   * Remove ${entityNameCamel}
   */
  async function remove(id: string | number): Promise<boolean> {
    loading.value = true;
    error.value = null;

    const result = await ${featureNameCamel}Api.delete(id);
    
    loading.value = false;

    if (result.error) {
      error.value = result.error;
      return false;
    }

    // Remove from items list
    items.value = items.value.filter(item => item.id !== id);
    
    // Clear selection if removed item was selected
    if (selectedId.value === id) {
      selectedId.value = null;
    }

    return true;
  }
` : ''}
  /**
   * Reset store to initial state
   */
  function $reset(): void {
    currentRequestId++;
    items.value = [];
    selectedId.value = null;
    filters.value = {};
    loading.value = false;
    error.value = null;
  }

  return {
    // State
    items,
    selectedId,
    filters,
    loading,
    error,
    
    // Getters
    filteredItems,
    selectedItem,
    stats,
    isLoading,
    hasError,
    
    // Actions
    fetchAll,
    fetchById,
    select,
    setFilters,
    clearFilters,${config.crud ? `
    create,
    update,
    remove,` : ''}
    $reset,
  };
});
`;
}

/**
 * Feature types template
 */
export function featureTypesTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { entityNamePascal, entityNameCamel } = names;
  
  return `import type { Entity, Timestamps } from '@/shared/types/common';

/**
 * ${entityNamePascal} entity
 */
export interface ${entityNamePascal} extends Entity, Timestamps {
  id: string;
  name: string;
  description?: string;
  // Add entity-specific fields here
}

/**
 * Filters for querying ${entityNameCamel}s
 */
export interface ${entityNamePascal}Filters {
  search?: string;
  // Add filter fields here
}
${config.crud ? `
/**
 * DTO for creating a new ${entityNameCamel}
 */
export interface Create${entityNamePascal}Dto {
  name: string;
  description?: string;
  // Add creation fields here
}

/**
 * DTO for updating an existing ${entityNameCamel}
 */
export interface Update${entityNamePascal}Dto {
  name?: string;
  description?: string;
  // Add update fields here
}
` : ''}
/**
 * View model for ${entityNamePascal} display
 */
export interface ${entityNamePascal}ViewModel {
  id: string;
  displayName: string;
  // Add computed/display fields here
}

/**
 * Map ${entityNamePascal} entity to view model
 */
export function to${entityNamePascal}ViewModel(${entityNameCamel}: ${entityNamePascal}): ${entityNamePascal}ViewModel {
  return {
    id: ${entityNameCamel}.id,
    displayName: ${entityNameCamel}.name,
  };
}
`;
}

/**
 * Feature API template
 */
export function featureApiTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNameCamel, entityNamePascal } = names;
  
  return `import { http } from '@/shared/api/http';
import type { ApiResponse } from '@/shared/types/common';
import type { ${entityNamePascal}, ${entityNamePascal}Filters${config.crud ? `, Create${entityNamePascal}Dto, Update${entityNamePascal}Dto` : ''} } from '../model/${featureNameCamel}.types';

const BASE_URL = '/${featureNameCamel}';

/**
 * ${featureNameCamel} API service
 * 
 * All HTTP calls for the ${featureNameCamel} feature go through this module.
 * Components should never make HTTP calls directly.
 */
export const ${featureNameCamel}Api = {
  /**
   * Get all ${featureNameCamel}
   */
  getAll(filters?: ${entityNamePascal}Filters): Promise<ApiResponse<${entityNamePascal}[]>> {
    return http.get<${entityNamePascal}[]>(BASE_URL, filters as Record<string, string>);
  },

  /**
   * Get single ${featureNameCamel} by ID
   */
  getById(id: string | number): Promise<ApiResponse<${entityNamePascal}>> {
    return http.get<${entityNamePascal}>(\`\${BASE_URL}/\${id}\`);
  },
${config.crud ? `
  /**
   * Create new ${featureNameCamel}
   */
  create(data: Create${entityNamePascal}Dto): Promise<ApiResponse<${entityNamePascal}>> {
    return http.post<${entityNamePascal}>(BASE_URL, data);
  },

  /**
   * Update existing ${featureNameCamel}
   */
  update(id: string | number, data: Update${entityNamePascal}Dto): Promise<ApiResponse<${entityNamePascal}>> {
    return http.patch<${entityNamePascal}>(\`\${BASE_URL}/\${id}\`, data);
  },

  /**
   * Delete ${featureNameCamel}
   */
  delete(id: string | number): Promise<ApiResponse<void>> {
    return http.delete<void>(\`\${BASE_URL}/\${id}\`);
  },
` : ''}};
`;
}

/**
 * Feature index (public API barrel) template
 */
export function featureIndexTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal, featureNameCamel, entityNamePascal } = names;
  
  const uiExports = config.withUi.map(ui => {
    const uiPascal = toPascalCase(ui);
    return `export { default as ${featureNamePascal}${uiPascal} } from './ui/${featureNamePascal}${uiPascal}.vue';`;
  }).join('\n');
  
  return `/**
 * ${featureNamePascal} feature public API
 * 
 * This is the ONLY entry point for importing from this feature.
 * Do not import directly from internal modules.
 * 
 * Usage:
 *   import { use${featureNamePascal}Store, ${featureNamePascal}List } from '@/features/${featureNameCamel}';
 */

// Store
export { use${featureNamePascal}Store } from './model/${featureNameCamel}.store';

// Types
export type {
  ${entityNamePascal},
  ${entityNamePascal}Filters,${config.crud ? `
  Create${entityNamePascal}Dto,
  Update${entityNamePascal}Dto,` : ''}
  ${entityNamePascal}ViewModel,
} from './model/${featureNameCamel}.types';

// Mappers
export { to${entityNamePascal}ViewModel } from './model/${featureNameCamel}.types';

// UI Components
${uiExports}
`;
}

/**
 * Smart page (container) component template
 */
export function smartPageTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal, featureNameCamel, entityNamePascal, entityNameCamel } = names;
  
  const hasFilters = config.withUi.includes('filters');
  const hasList = config.withUi.includes('list');
  
  // Extract CRUD event handlers to avoid nested ternary in template
  const crudListEvents = config.crud ? `
        @edit="handleItemEdit"
        @delete="handleItemDelete"` : '';
  
  return `<script setup lang="ts">
/**
 * ${featureNamePascal} Page
 * 
 * Smart/container component that:
 * - Owns data fetching and route params
 * - Interacts with the store
 * - Computes view model from store state
 * - Passes props to dumb components
 * - Handles events emitted by dumb components
 */
import { computed, onMounted } from 'vue';
import { use${featureNamePascal}Store } from '@/features/${featureNameCamel}';
import { to${entityNamePascal}ViewModel } from '@/features/${featureNameCamel}';
import type { ${entityNamePascal}Filters } from '@/features/${featureNameCamel}';
${hasList ? `import ${featureNamePascal}List from '@/features/${featureNameCamel}/ui/${featureNamePascal}List.vue';` : ''}
${hasFilters ? `import ${featureNamePascal}Filters from '@/features/${featureNameCamel}/ui/${featureNamePascal}Filters.vue';` : ''}
import ${entityNamePascal}Card from '@/entities/${entityNameCamel}/ui/${entityNamePascal}Card.vue';

// Store
const store = use${featureNamePascal}Store();

// Computed view model
const vm = computed(() => ({
  items: store.filteredItems.map(to${entityNamePascal}ViewModel),
  selectedId: store.selectedId,
  isLoading: store.isLoading,
  hasError: store.hasError,
  error: store.error,
  stats: store.stats,
  filters: store.filters,
}));

// Lifecycle
onMounted(() => {
  store.fetchAll();
});

// Event handlers
${hasFilters ? `function handleFiltersChange(filters: ${entityNamePascal}Filters): void {
  store.setFilters(filters);
}

function handleFiltersClear(): void {
  store.clearFilters();
}
` : ''}
function handleItemSelect(id: string): void {
  store.select(id);
}
${config.crud ? `
function handleItemCreate(): void {
  // Navigate to create form or open modal
  console.log('Create new ${entityNameCamel}');
}

function handleItemEdit(id: string): void {
  // Navigate to edit form or open modal
  console.log('Edit ${entityNameCamel}:', id);
}

function handleItemDelete(id: string): void {
  if (confirm('Are you sure you want to delete this ${entityNameCamel}?')) {
    store.remove(id);
  }
}
` : ''}
</script>

<template>
  <div class="${featureNameCamel}-page">
    <header class="page-header">
      <h1>${featureNamePascal}</h1>
      <p class="text-gray-600">
        Showing {{ vm.stats.filtered }} of {{ vm.stats.total }} items
      </p>
    </header>

    <div class="page-content">
${hasFilters ? `      <!-- Filters (dumb component) -->
      <${featureNamePascal}Filters
        :filters="vm.filters"
        :disabled="vm.isLoading"
        @change="handleFiltersChange"
        @clear="handleFiltersClear"
      />
` : ''}
      <!-- Loading state -->
      <div v-if="vm.isLoading" class="loading-state">
        Loading ${featureNameCamel}...
      </div>

      <!-- Error state -->
      <div v-else-if="vm.hasError" class="error-state">
        <p>Error: {{ vm.error?.message }}</p>
        <button @click="store.fetchAll()">Retry</button>
      </div>

      <!-- Empty state -->
      <div v-else-if="vm.items.length === 0" class="empty-state">
        <p>No ${featureNameCamel} found.</p>
      </div>

      <!-- Items list -->
${hasList ? `      <${featureNamePascal}List
        v-else
        :items="vm.items"
        :selected-id="vm.selectedId"
        @select="handleItemSelect"${crudListEvents}
      >
        <template #item="{ item }">
          <${entityNamePascal}Card
            :${entityNameCamel}="item"
            :selected="item.id === vm.selectedId"
            @click="handleItemSelect(item.id)"
          />
        </template>
      </${featureNamePascal}List>` : `      <div v-else class="items-grid">
        <${entityNamePascal}Card
          v-for="item in vm.items"
          :key="item.id"
          :${entityNameCamel}="item"
          :selected="item.id === vm.selectedId"
          @click="handleItemSelect(item.id)"
        />
      </div>`}
    </div>
  </div>
</template>

<style scoped>
.${featureNameCamel}-page {
  padding: 1.5rem;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h1 {
  font-size: 1.875rem;
  font-weight: bold;
  color: #111827;
  margin-bottom: 0.25rem;
}

.page-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.loading-state,
.error-state,
.empty-state {
  padding: 2rem;
  text-align: center;
  color: #6b7280;
}

.error-state {
  color: #dc2626;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}
</style>
`;
}

/**
 * Dumb list component template
 */
export function dumbListTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal, entityNamePascal } = names;
  
  return `<script setup lang="ts">
/**
 * ${featureNamePascal} List
 * 
 * Presentational (dumb) component:
 * - NO store imports
 * - NO router imports  
 * - NO HTTP calls
 * - Only props and emits
 */
import type { ${entityNamePascal}ViewModel } from '../model/${config.name}.types';

export interface Props {
  items: ${entityNamePascal}ViewModel[];
  selectedId?: string | null;
}

defineProps<Props>();

defineEmits<{
  select: [id: string];${config.crud ? `
  edit: [id: string];
  delete: [id: string];` : ''}
}>();
</script>

<template>
  <div class="${config.name}-list">
    <ul class="list-items">
      <li
        v-for="item in items"
        :key="item.id"
        :class="['list-item', { 'is-selected': item.id === selectedId }]"
      >
        <slot name="item" :item="item">
          <div class="item-content" @click="$emit('select', item.id)">
            <span class="item-name">{{ item.displayName }}</span>
          </div>
${config.crud ? `          <div class="item-actions">
            <button
              class="action-btn edit"
              title="Edit"
              @click.stop="$emit('edit', item.id)"
            >
              ✏️
            </button>
            <button
              class="action-btn delete"
              title="Delete"
              @click.stop="$emit('delete', item.id)"
            >
              🗑️
            </button>
          </div>` : ''}
        </slot>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.${config.name}-list {
  width: 100%;
}

.list-items {
  list-style: none;
  padding: 0;
  margin: 0;
}

.list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  margin-bottom: 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
}

.list-item:hover {
  background-color: #f9fafb;
}

.list-item.is-selected {
  background-color: #eff6ff;
  border-color: #3b82f6;
}

.item-content {
  flex: 1;
}

.item-name {
  font-weight: 500;
  color: #111827;
}

.item-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 0.25rem;
  transition: background-color 0.2s;
}

.action-btn:hover {
  background-color: #e5e7eb;
}
</style>
`;
}

/**
 * Dumb filters component template
 */
export function dumbFiltersTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal, entityNamePascal } = names;
  
  return `<script setup lang="ts">
/**
 * ${featureNamePascal} Filters
 * 
 * Presentational (dumb) component:
 * - NO store imports
 * - NO router imports
 * - NO HTTP calls
 * - Only props and emits
 */
import { ref, watch } from 'vue';
import type { ${entityNamePascal}Filters } from '../model/${config.name}.types';
import AppButton from '@/shared/ui/AppButton.vue';

export interface Props {
  filters: ${entityNamePascal}Filters;
  disabled?: boolean;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  change: [filters: ${entityNamePascal}Filters];
  clear: [];
}>();

// Local state for form
const search = ref(props.filters.search ?? '');

// Sync with parent filters
watch(() => props.filters, (newFilters) => {
  search.value = newFilters.search ?? '';
}, { deep: true });

// Emit on search change (debounce handled by parent if needed)
function handleSearchInput(): void {
  emit('change', { ...props.filters, search: search.value || undefined });
}

function handleClear(): void {
  search.value = '';
  emit('clear');
}
</script>

<template>
  <div class="${config.name}-filters">
    <div class="filters-row">
      <div class="search-field">
        <input
          v-model="search"
          type="text"
          placeholder="Search..."
          :disabled="disabled"
          class="search-input"
          @input="handleSearchInput"
        />
      </div>

      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled || !search"
        @click="handleClear"
      >
        Clear
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.${config.name}-filters {
  padding: 1rem;
  background-color: #f9fafb;
  border-radius: 0.5rem;
  margin-bottom: 1rem;
}

.filters-row {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.search-field {
  flex: 1;
}

.search-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  font-size: 0.875rem;
}

.search-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.search-input:disabled {
  background-color: #f3f4f6;
  cursor: not-allowed;
}
</style>
`;
}

/**
 * Dumb form component template
 */
export function dumbFormTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal, entityNamePascal } = names;
  
  return `<script setup lang="ts">
/**
 * ${featureNamePascal} Form
 * 
 * Presentational (dumb) component:
 * - NO store imports
 * - NO router imports
 * - NO HTTP calls
 * - Only props and emits
 */
import { ref, watch } from 'vue';
import type { Create${entityNamePascal}Dto } from '../model/${config.name}.types';
import AppButton from '@/shared/ui/AppButton.vue';

export interface Props {
  initialData?: Partial<Create${entityNamePascal}Dto>;
  loading?: boolean;
  submitLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  initialData: () => ({}),
  loading: false,
  submitLabel: 'Save',
});

const emit = defineEmits<{
  submit: [data: Create${entityNamePascal}Dto];
  cancel: [];
}>();

// Form state
const formData = ref<Create${entityNamePascal}Dto>({
  name: props.initialData.name ?? '',
  description: props.initialData.description ?? '',
});

// Sync with initial data changes
watch(() => props.initialData, (data) => {
  formData.value = {
    name: data.name ?? '',
    description: data.description ?? '',
  };
}, { deep: true });

function handleSubmit(): void {
  emit('submit', { ...formData.value });
}

function handleCancel(): void {
  emit('cancel');
}
</script>

<template>
  <form class="${config.name}-form" @submit.prevent="handleSubmit">
    <div class="form-field">
      <label for="name" class="field-label">Name</label>
      <input
        id="name"
        v-model="formData.name"
        type="text"
        required
        :disabled="loading"
        class="field-input"
        placeholder="Enter name..."
      />
    </div>

    <div class="form-field">
      <label for="description" class="field-label">Description</label>
      <textarea
        id="description"
        v-model="formData.description"
        :disabled="loading"
        class="field-input field-textarea"
        placeholder="Enter description..."
        rows="3"
      />
    </div>

    <div class="form-actions">
      <AppButton
        type="button"
        variant="ghost"
        :disabled="loading"
        @click="handleCancel"
      >
        Cancel
      </AppButton>
      <AppButton
        type="submit"
        variant="primary"
        :loading="loading"
        :disabled="!formData.name"
      >
        {{ submitLabel }}
      </AppButton>
    </div>
  </form>
</template>

<style scoped>
.${config.name}-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.field-input {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  font-size: 0.875rem;
}

.field-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.field-input:disabled {
  background-color: #f3f4f6;
  cursor: not-allowed;
}

.field-textarea {
  resize: vertical;
  min-height: 4rem;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
`;
}

/**
 * Dumb toolbar component template
 */
export function dumbToolbarTemplate(config: FeatureConfig): string {
  const names = getFeatureNames(config);
  const { featureNamePascal } = names;
  
  return `<script setup lang="ts">
/**
 * ${featureNamePascal} Toolbar
 * 
 * Presentational (dumb) component:
 * - NO store imports
 * - NO router imports
 * - NO HTTP calls
 * - Only props and emits
 */
import AppButton from '@/shared/ui/AppButton.vue';

export interface Props {
  title?: string;
  showCreate?: boolean;
  showRefresh?: boolean;
  loading?: boolean;
}

withDefaults(defineProps<Props>(), {
  title: '${featureNamePascal}',
  showCreate: true,
  showRefresh: true,
  loading: false,
});

defineEmits<{
  create: [];
  refresh: [];
}>();
</script>

<template>
  <div class="${config.name}-toolbar">
    <h2 class="toolbar-title">{{ title }}</h2>

    <div class="toolbar-actions">
      <AppButton
        v-if="showRefresh"
        variant="ghost"
        size="sm"
        :loading="loading"
        @click="$emit('refresh')"
      >
        ↻ Refresh
      </AppButton>

      <AppButton
        v-if="showCreate"
        variant="primary"
        size="sm"
        :disabled="loading"
        @click="$emit('create')"
      >
        + Create
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.${config.name}-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  background-color: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  margin-bottom: 1rem;
}

.toolbar-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #111827;
  margin: 0;
}

.toolbar-actions {
  display: flex;
  gap: 0.5rem;
}
</style>
`;
}
