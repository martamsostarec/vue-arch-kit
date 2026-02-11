/**
 * Shared HTTP client template
 */
export function httpTemplate(): string {
  return `import type { ApiError, ApiResponse } from '@/shared/types/common';

/**
 * Base HTTP client with typed responses and error handling
 */
class HttpClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
  }

  /**
   * Set authorization token
   */
  setAuthToken(token: string): void {
    this.defaultHeaders['Authorization'] = \`Bearer \${token}\`;
  }

  /**
   * Clear authorization token
   */
  clearAuthToken(): void {
    delete this.defaultHeaders['Authorization'];
  }

  /**
   * Make a typed HTTP request
   */
  async request<T>(
    method: string,
    endpoint: string,
    options: {
      body?: unknown;
      params?: Record<string, string | number | boolean | undefined>;
      headers?: Record<string, string>;
      signal?: AbortSignal;
    } = {}
  ): Promise<ApiResponse<T>> {
    const { body, params, headers, signal } = options;

    // Build URL with query params
    let url = \`\${this.baseUrl}\${endpoint}\`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += \`?\${queryString}\`;
      }
    }

    try {
      const response = await fetch(url, {
        method,
        headers: { ...this.defaultHeaders, ...headers },
        body: body ? JSON.stringify(body) : undefined,
        signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const error: ApiError = {
          code: response.status.toString(),
          message: errorData.message || response.statusText,
          details: errorData.details,
        };
        return { data: null as T, error };
      }

      // Handle empty responses
      const text = await response.text();
      const data = text ? JSON.parse(text) : null;

      return { data, error: null };
    } catch (err) {
      // Handle abort
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          data: null as T,
          error: { code: 'ABORTED', message: 'Request was cancelled' },
        };
      }

      // Handle network errors
      const error: ApiError = {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unknown error occurred',
      };
      return { data: null as T, error };
    }
  }

  /**
   * GET request
   */
  get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>,
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    return this.request<T>('GET', endpoint, { params, signal });
  }

  /**
   * POST request
   */
  post<T>(
    endpoint: string,
    body?: unknown,
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    return this.request<T>('POST', endpoint, { body, signal });
  }

  /**
   * PUT request
   */
  put<T>(
    endpoint: string,
    body?: unknown,
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    return this.request<T>('PUT', endpoint, { body, signal });
  }

  /**
   * PATCH request
   */
  patch<T>(
    endpoint: string,
    body?: unknown,
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    return this.request<T>('PATCH', endpoint, { body, signal });
  }

  /**
   * DELETE request
   */
  delete<T>(
    endpoint: string,
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    return this.request<T>('DELETE', endpoint, { signal });
  }
}

// Export singleton instance
export const http = new HttpClient();

// Export class for custom instances
export { HttpClient };
`;
}

/**
 * Common types template
 */
export function commonTypesTemplate(): string {
  return `/**
 * Common types used across the application
 */

/**
 * API error shape
 */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * API response wrapper
 */
export interface ApiResponse<T> {
  data: T;
  error: ApiError | null;
}

/**
 * Pagination params
 */
export interface PaginationParams {
  page: number;
  limit: number;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Sort direction
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Sort params
 */
export interface SortParams {
  field: string;
  direction: SortDirection;
}

/**
 * Loading state
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

/**
 * Async state for data fetching
 */
export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
}

/**
 * Entity with ID
 */
export interface Entity {
  id: string | number;
}

/**
 * Timestamps mixin
 */
export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}
`;
}

/**
 * useDebounce composable template
 */
export function useDebounceTemplate(): string {
  return `import { ref, watch, type Ref } from 'vue';

/**
 * Debounce a ref value
 * @param source - Source ref to debounce
 * @param delay - Delay in milliseconds
 * @returns Debounced ref
 */
export function useDebounce<T>(source: Ref<T>, delay = 300): Ref<T> {
  const debounced = ref(source.value) as Ref<T>;
  let timeout: ReturnType<typeof setTimeout>;

  watch(source, (newValue) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      debounced.value = newValue;
    }, delay);
  });

  return debounced;
}

/**
 * Create a debounced function
 * @param fn - Function to debounce
 * @param delay - Delay in milliseconds
 * @returns Debounced function
 */
export function useDebounceFn<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay = 300
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}
`;
}

/**
 * useAsyncState composable template
 */
export function useAsyncStateTemplate(): string {
  return `import { ref, shallowRef, type Ref, type ShallowRef } from 'vue';
import type { ApiError } from '@/shared/types/common';

export interface UseAsyncStateReturn<T> {
  data: ShallowRef<T | null>;
  loading: Ref<boolean>;
  error: Ref<ApiError | null>;
  execute: (...args: unknown[]) => Promise<T | null>;
  reset: () => void;
}

/**
 * Async state management composable with stale request handling
 * @param asyncFn - Async function to execute
 * @param initialData - Initial data value
 */
export function useAsyncState<T>(
  asyncFn: (...args: unknown[]) => Promise<{ data: T; error: ApiError | null }>,
  initialData: T | null = null
): UseAsyncStateReturn<T> {
  const data = shallowRef<T | null>(initialData);
  const loading = ref(false);
  const error = ref<ApiError | null>(null);

  // Track current request to handle stale responses
  let currentRequestId = 0;

  const execute = async (...args: unknown[]): Promise<T | null> => {
    const requestId = ++currentRequestId;
    
    loading.value = true;
    error.value = null;

    try {
      const result = await asyncFn(...args);
      
      // Only update state if this is still the current request
      if (requestId === currentRequestId) {
        if (result.error) {
          error.value = result.error;
          data.value = null;
          return null;
        }
        data.value = result.data;
        return result.data;
      }
      
      return null;
    } catch (err) {
      // Only update error if this is still the current request
      if (requestId === currentRequestId) {
        error.value = {
          code: 'UNKNOWN',
          message: err instanceof Error ? err.message : 'Unknown error',
        };
      }
      return null;
    } finally {
      // Only update loading if this is still the current request
      if (requestId === currentRequestId) {
        loading.value = false;
      }
    }
  };

  const reset = () => {
    currentRequestId++;
    data.value = initialData;
    loading.value = false;
    error.value = null;
  };

  return {
    data,
    loading,
    error,
    execute,
    reset,
  };
}
`;
}

/**
 * App Button shared component template
 */
export function appButtonTemplate(): string {
  return `<script setup lang="ts">
/**
 * Shared button component
 * Presentational component - no store/router/http imports
 */

export interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  disabled: false,
  loading: false,
  type: 'button',
});

defineEmits<{
  click: [event: MouseEvent];
}>();

const variantClasses = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
  secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 focus:ring-gray-500',
};

const sizeClasses = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-base',
  lg: 'px-6 py-3 text-lg',
};
</script>

<template>
  <button
    :type="props.type"
    :disabled="props.disabled || props.loading"
    :class="[
      'inline-flex items-center justify-center font-medium rounded-md',
      'focus:outline-none focus:ring-2 focus:ring-offset-2',
      'transition-colors duration-200',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      variantClasses[props.variant],
      sizeClasses[props.size],
    ]"
    @click="$emit('click', $event)"
  >
    <svg
      v-if="props.loading"
      class="animate-spin -ml-1 mr-2 h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        class="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        stroke-width="4"
      />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
    <slot />
  </button>
</template>
`;
}

/**
 * Main app entry template
 */
export function mainTemplate(): string {
  return `import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { router } from './router';
import App from './App.vue';

// Import global styles
import './style.css';

const app = createApp(App);

// Install plugins
app.use(createPinia());
app.use(router);

// Mount app
app.mount('#app');
`;
}

/**
 * App.vue template
 */
export function appVueTemplate(): string {
  return `<script setup lang="ts">
import { RouterView } from 'vue-router';
</script>

<template>
  <div id="app">
    <RouterView />
  </div>
</template>

<style>
#app {
  min-height: 100vh;
}
</style>
`;
}

/**
 * Router index template
 */
export function routerIndexTemplate(): string {
  return `import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

/**
 * Application routes
 * 
 * Route structure:
 * - All feature pages are lazy-loaded
 * - Routes are organized by feature/domain
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomePage.vue'),
  },
  // Feature routes will be auto-registered below this line
  // [ROUTE_INJECTION_POINT]
];

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Navigation guards can be added here
router.beforeEach((to, from, next) => {
  // Add authentication checks, analytics, etc.
  next();
});

export default router;
`;
}

/**
 * Pinia setup template
 */
export function piniaTemplate(): string {
  return `import { createPinia } from 'pinia';

/**
 * Pinia store instance
 * 
 * Plugins can be added here:
 * - Persistence
 * - Devtools
 * - Custom plugins
 */
export const pinia = createPinia();

// Example: Add persistence plugin
// import { createPersistedState } from 'pinia-plugin-persistedstate';
// pinia.use(createPersistedState());

export default pinia;
`;
}

/**
 * Home page template
 */
export function homePageTemplate(): string {
  return `<script setup lang="ts">
/**
 * Home page
 * Smart/container component - handles routing and store interactions
 */
import { computed } from 'vue';
import AppButton from '@/shared/ui/AppButton.vue';

const welcomeMessage = computed(() => 'Welcome to Vue Arch Kit!');
</script>

<template>
  <div class="home-page">
    <div class="container mx-auto px-4 py-8">
      <h1 class="text-4xl font-bold text-gray-900 mb-4">
        {{ welcomeMessage }}
      </h1>
      <p class="text-lg text-gray-600 mb-8">
        Your Vue 3 application is set up with feature-first architecture.
      </p>
      <div class="flex gap-4">
        <AppButton variant="primary">
          Get Started
        </AppButton>
        <AppButton variant="secondary">
          Learn More
        </AppButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
}
</style>
`;
}

/**
 * Vite config template (with path aliases)
 */
export function viteConfigTemplate(): string {
  return `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
`;
}

/**
 * TypeScript config for Vue project
 */
export function tsconfigAppTemplate(): string {
  return `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",

    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,

    /* Path aliases */
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
`;
}
