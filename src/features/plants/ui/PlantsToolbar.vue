<script setup lang="ts">
/**
 * PlantsToolbar
 * 
 * Presentational (dumb) component:
 * - NO store imports
 * - NO router imports
 * - NO HTTP calls
 * - Only props and emits
 */

</script>

<template>
  <div class="plantsToolbar">
    <!-- PlantsToolbar content -->
    <slot />
  </div>
</template>

<style scoped>
.plantsToolbar {
  /* Component styles */
}
</style>
