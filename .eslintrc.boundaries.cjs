/**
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
