<template>
  <TrendBoard @select-trend="openDrawer" />
  <TrendDrawer
    :trend-id="activeTrendId"
    :is-open="drawerOpen"
    @close="closeDrawer"
  />
</template>

<script setup>
import { ref } from 'vue'
import TrendBoard from './components/TrendBoard.vue'
import TrendDrawer from './components/TrendDrawer.vue'

const drawerOpen = ref(false)
const activeTrendId = ref(null)

function openDrawer(trendId) {
  activeTrendId.value = trendId
  drawerOpen.value = true
}

function closeDrawer() {
  drawerOpen.value = false
  activeTrendId.value = null
}
</script>
