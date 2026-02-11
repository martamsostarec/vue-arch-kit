import { toPascalCase, toCamelCase } from '../utils/files.js';

export interface EntityConfig {
  name: string;
  feature?: string;
}

/**
 * Entity types template
 */
export function entityTypesTemplate(config: EntityConfig): string {
  const entityPascal = toPascalCase(config.name);
  const entityCamel = toCamelCase(config.name);
  
  return `import type { Entity, Timestamps } from '@/shared/types/common';

/**
 * ${entityPascal} entity type
 * 
 * This defines the core ${entityCamel} shape used across the application.
 * Feature-specific variations should extend or adapt this type.
 */
export interface ${entityPascal} extends Entity, Timestamps {
  id: string;
  name: string;
  description?: string;
  // Add core entity fields here
}

/**
 * Partial ${entityPascal} for updates
 */
export type Partial${entityPascal} = Partial<Omit<${entityPascal}, 'id' | 'createdAt' | 'updatedAt'>>;

/**
 * ${entityPascal} with computed/derived fields
 */
export interface ${entityPascal}Extended extends ${entityPascal} {
  // Add computed fields here
  displayLabel?: string;
}

/**
 * Map raw data to ${entityPascal} entity
 */
export function to${entityPascal}(data: Record<string, unknown>): ${entityPascal} {
  return {
    id: String(data.id ?? ''),
    name: String(data.name ?? ''),
    description: data.description ? String(data.description) : undefined,
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
  };
}

/**
 * Validate ${entityPascal} data
 */
export function is${entityPascal}Valid(${entityCamel}: Partial<${entityPascal}>): ${entityCamel} is ${entityPascal} {
  return Boolean(
    ${entityCamel}.id &&
    ${entityCamel}.name &&
    ${entityCamel}.createdAt &&
    ${entityCamel}.updatedAt
  );
}
`;
}

/**
 * Entity card component template
 */
export function entityCardTemplate(config: EntityConfig): string {
  const entityPascal = toPascalCase(config.name);
  const entityCamel = toCamelCase(config.name);
  
  return `<script setup lang="ts">
/**
 * ${entityPascal} Card
 * 
 * Presentational (dumb) component for displaying a ${entityCamel}.
 * - NO store imports
 * - NO router imports
 * - NO HTTP calls
 * - Only props and emits
 */

export interface ${entityPascal}CardData {
  id: string;
  displayName: string;
}

export interface Props {
  ${entityCamel}: ${entityPascal}CardData;
  selected?: boolean;
  showActions?: boolean;
}

withDefaults(defineProps<Props>(), {
  selected: false,
  showActions: false,
});

defineEmits<{
  click: [];
  edit: [id: string];
  delete: [id: string];
}>();
</script>

<template>
  <div
    :class="['${entityCamel}-card', { 'is-selected': selected }]"
    @click="$emit('click')"
  >
    <div class="card-content">
      <h3 class="card-title">{{ ${entityCamel}.displayName }}</h3>
    </div>

    <div v-if="showActions" class="card-actions">
      <button
        class="action-btn"
        title="Edit"
        @click.stop="$emit('edit', ${entityCamel}.id)"
      >
        ✏️
      </button>
      <button
        class="action-btn"
        title="Delete"
        @click.stop="$emit('delete', ${entityCamel}.id)"
      >
        🗑️
      </button>
    </div>
  </div>
</template>

<style scoped>
.${entityCamel}-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background-color: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
}

.${entityCamel}-card:hover {
  border-color: #d1d5db;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.${entityCamel}-card.is-selected {
  border-color: #3b82f6;
  background-color: #eff6ff;
}

.card-content {
  flex: 1;
}

.card-title {
  font-size: 1rem;
  font-weight: 500;
  color: #111827;
  margin: 0;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  background: none;
  border: none;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
  border-radius: 0.25rem;
  transition: background-color 0.2s;
}

.action-btn:hover {
  background-color: #f3f4f6;
}
</style>
`;
}

/**
 * Entity index (public API barrel) template
 */
export function entityIndexTemplate(config: EntityConfig): string {
  const entityPascal = toPascalCase(config.name);
  const entityCamel = toCamelCase(config.name);
  
  return `/**
 * ${entityPascal} entity public API
 * 
 * This is the ONLY entry point for importing from this entity.
 * Do not import directly from internal modules.
 */

// Types
export type {
  ${entityPascal},
  Partial${entityPascal},
  ${entityPascal}Extended,
} from './model/${entityCamel}.types';

// Mappers/Validators
export {
  to${entityPascal},
  is${entityPascal}Valid,
} from './model/${entityCamel}.types';

// UI Components
export { default as ${entityPascal}Card } from './ui/${entityPascal}Card.vue';
`;
}
