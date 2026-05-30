<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="isOpen" class="drawer-overlay" @click.self="$emit('close')">
        <aside class="drawer">
          <!-- Header -->
          <div class="drawer-header">
            <h2>Trend Analytics</h2>
            <button class="close-btn" @click="$emit('close')" aria-label="Close drawer">✕</button>
          </div>

          <!-- Sentiment filter — changing this ref auto-retriggers the query -->
          <div class="filter-bar">
            <label for="minSentiment">Min sentiment score</label>
            <div class="slider-row">
              <input
                id="minSentiment"
                v-model.number="minSentiment"
                type="range"
                min="0"
                max="1"
                step="0.05"
                class="slider"
              />
              <span class="slider-value">{{ (minSentiment * 100).toFixed(0) }}%</span>
            </div>
          </div>

          <!-- Body -->
          <div class="drawer-body">
            <div v-if="loading" class="state-box state-loading">
              <span class="spinner" /> Fetching signals…
            </div>

            <div v-else-if="error" class="state-box state-error">
              <strong>Error:</strong> {{ error.message }}
            </div>

            <template v-else-if="result?.trendDetails">
              <div class="trend-meta">
                <span class="kw">#{{ result.trendDetails.keyword }}</span>
                <span
                  class="active-badge"
                  :class="result.trendDetails.isActive ? 'active' : 'inactive'"
                >
                  {{ result.trendDetails.isActive ? 'Active' : 'Inactive' }}
                </span>
              </div>

              <!-- Metrics summary -->
              <div class="metrics-grid">
                <div class="metric-cell">
                  <span class="metric-label">Volume</span>
                  <span class="metric-value">
                    {{ result.trendDetails.metrics.volume.toLocaleString() }}
                  </span>
                </div>
                <div class="metric-cell">
                  <span class="metric-label">Velocity</span>
                  <span class="metric-value">
                    {{ result.trendDetails.metrics.velocity.toFixed(1) }}/hr
                  </span>
                </div>
                <div class="metric-cell">
                  <span class="metric-label">Reach</span>
                  <span class="metric-value">
                    {{ result.trendDetails.metrics.reach.toLocaleString() }}
                  </span>
                </div>
                <div class="metric-cell">
                  <span class="metric-label">Sentiment</span>
                  <span
                    class="metric-value"
                    :class="sentimentClass(result.trendDetails.metrics.sentimentScore)"
                  >
                    {{ (result.trendDetails.metrics.sentimentScore * 100).toFixed(0) }}%
                  </span>
                </div>
              </div>

              <!-- Signals list -->
              <h3 class="signals-heading">
                Signals
                <span class="signal-count">
                  {{ result.trendDetails.signals.length }}
                </span>
              </h3>

              <p v-if="result.trendDetails.signals.length === 0" class="no-signals">
                No signals above {{ (minSentiment * 100).toFixed(0) }}% sentiment.
              </p>

              <ul v-else class="signal-list">
                <li
                  v-for="signal in result.trendDetails.signals"
                  :key="signal.id"
                  class="signal-item"
                >
                  <div class="signal-top">
                    <span class="source-tag" :class="signal.source">{{ signal.source }}</span>
                    <span class="signal-sentiment" :class="sentimentClass(signal.sentiment)">
                      {{ (signal.sentiment * 100).toFixed(0) }}%
                    </span>
                  </div>
                  <p class="signal-content">{{ signal.content }}</p>
                  <div class="signal-footer">
                    <time>{{ formatDate(signal.capturedAt) }}</time>
                    <a
                      v-if="signal.url"
                      :href="signal.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="signal-link"
                    >
                      View source ↗
                    </a>
                  </div>
                </li>
              </ul>
            </template>

            <div v-else-if="!loading" class="state-box state-empty">
              Trend not found.
            </div>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useQuery } from '@vue/apollo-composable'
import { gql } from '@apollo/client/core'

const props = defineProps({
  trendId: {
    type: String,
    default: null,
  },
  isOpen: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['close'])

// --- reactive filter variable ---
// Changing minSentiment automatically updates the GQL variables, triggering a refetch.
// .NET Blazor analogy: this ref is like a [Parameter] bound with @bind on an <input>,
// where Blazor calls StateHasChanged() to re-render. Here Vue's reactivity system
// calls the query again because variables is a computed/reactive object.
const minSentiment = ref(0)

const TREND_DETAILS_QUERY = gql`
  query TrendDetails($id: ID!, $minSentiment: Float) {
    trendDetails(id: $id) {
      id
      keyword
      isActive
      metrics {
        volume
        velocity
        reach
        sentimentScore
        peakAt
      }
      signals(minSentiment: $minSentiment) {
        id
        source
        content
        sentiment
        capturedAt
        url
      }
    }
  }
`

// enabled: false when drawer is closed — no wasted network requests.
// Equivalent to lazy-loading a Blazor component: data only fetches when the
// component is actually rendered/visible.
const { result, loading, error } = useQuery(
  TREND_DETAILS_QUERY,
  // variables() as a function: Vue tracks reactive reads inside it.
  // When minSentiment.value or props.trendId changes, Apollo re-executes.
  () => ({
    id: props.trendId,
    minSentiment: minSentiment.value,
  }),
  () => ({
    enabled: props.isOpen && props.trendId != null,
    fetchPolicy: 'cache-and-network',
  }),
)

// Reset filter when a new trend is opened
watch(
  () => props.trendId,
  () => { minSentiment.value = 0 },
)

function sentimentClass(score) {
  if (score >= 0.6) return 'positive'
  if (score <= 0.3) return 'negative'
  return 'neutral'
}

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style scoped>
.drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 100;
  display: flex;
  justify-content: flex-end;
}

.drawer {
  width: 420px;
  max-width: 100vw;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}

/* slide-in / slide-out transition */
.drawer-enter-active,
.drawer-leave-active {
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}
.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(100%);
}
/* overlay fade */
.drawer-enter-active .drawer-overlay,
.drawer-leave-active .drawer-overlay {
  transition: opacity 0.28s;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}

.drawer-header h2 {
  font-size: 1.1rem;
  font-weight: 600;
  color: #111827;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.1rem;
  cursor: pointer;
  color: #6b7280;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background 0.15s;
}

.close-btn:hover {
  background: #f3f4f6;
  color: #111827;
}

.filter-bar {
  padding: 14px 20px;
  border-bottom: 1px solid #f3f4f6;
  background: #fafafa;
  flex-shrink: 0;
}

.filter-bar label {
  display: block;
  font-size: 0.78rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 8px;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider {
  flex: 1;
  accent-color: #2563eb;
}

.slider-value {
  font-size: 0.85rem;
  font-weight: 600;
  color: #1d4ed8;
  min-width: 36px;
  text-align: right;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.state-box {
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  font-size: 0.9rem;
  margin-top: 8px;
}

.state-loading {
  background: #f0f9ff;
  color: #0369a1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.state-error {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
}

.state-empty {
  background: #f9fafb;
  color: #9ca3af;
}

.spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid #bae6fd;
  border-top-color: #0369a1;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.trend-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.kw {
  font-size: 1.2rem;
  font-weight: 700;
  color: #1d4ed8;
}

.active-badge {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 9999px;
}

.active-badge.active {
  background: #dcfce7;
  color: #166534;
}

.active-badge.inactive {
  background: #f3f4f6;
  color: #6b7280;
}

.metrics-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 22px;
}

.metric-cell {
  background: #f9fafb;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.metric-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9ca3af;
  font-weight: 600;
}

.metric-value {
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

.metric-value.positive { color: #166534; }
.metric-value.neutral  { color: #854d0e; }
.metric-value.negative { color: #991b1b; }

.signals-heading {
  font-size: 0.9rem;
  font-weight: 700;
  color: #374151;
  margin: 0 0 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.signal-count {
  background: #e5e7eb;
  color: #374151;
  font-size: 0.72rem;
  padding: 1px 7px;
  border-radius: 9999px;
}

.no-signals {
  font-size: 0.85rem;
  color: #9ca3af;
  font-style: italic;
  text-align: center;
  padding: 16px 0;
}

.signal-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.signal-item {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 14px;
  background: #fff;
}

.signal-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.source-tag {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 2px 7px;
  border-radius: 4px;
  background: #e0e7ff;
  color: #3730a3;
}

.source-tag.twitter   { background: #dbeafe; color: #1d4ed8; }
.source-tag.reddit    { background: #fee2e2; color: #dc2626; }
.source-tag.news      { background: #fef9c3; color: #854d0e; }
.source-tag.instagram { background: #fce7f3; color: #9d174d; }
.source-tag.manual    { background: #f3f4f6; color: #6b7280; }

.signal-sentiment {
  font-size: 0.78rem;
  font-weight: 700;
}

.signal-sentiment.positive { color: #166534; }
.signal-sentiment.neutral  { color: #854d0e; }
.signal-sentiment.negative { color: #991b1b; }

.signal-content {
  font-size: 0.85rem;
  color: #374151;
  line-height: 1.5;
  margin: 0 0 8px;
}

.signal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: #9ca3af;
}

.signal-link {
  color: #2563eb;
  text-decoration: none;
  font-weight: 500;
}

.signal-link:hover {
  text-decoration: underline;
}
</style>
