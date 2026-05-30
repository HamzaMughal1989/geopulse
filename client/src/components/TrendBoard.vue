<template>
  <div class="trend-board">
    <header class="board-header">
      <h1>GeoPulse</h1>
      <p class="subtitle">Real-Time Local Trend Aggregator</p>
    </header>

    <div v-if="loading" class="state-box state-loading">
      <span class="spinner" />
      Loading geos…
    </div>

    <div v-else-if="error" class="state-box state-error">
      <strong>Query failed:</strong> {{ error.message }}
    </div>

    <template v-else-if="result">
      <div v-if="result.activeGeos.length === 0" class="state-box state-empty">
        No active geos found.
      </div>

      <section
        v-for="geo in result.activeGeos"
        :key="geo.id"
        class="geo-card"
      >
        <div class="geo-header">
          <h2>{{ geo.name }}</h2>
          <span class="geo-meta">{{ geo.country }} · {{ geo.timezone }}</span>
        </div>

        <p v-if="geo.trends.length === 0" class="no-trends">
          No active trends for this geo.
        </p>

        <ul v-else class="trend-list">
          <li
            v-for="trend in geo.trends"
            :key="trend.id"
            class="trend-item"
            @click="$emit('select-trend', trend.id)"
          >
            <div class="trend-top">
              <span class="keyword">#{{ trend.keyword }}</span>
              <span
                class="sentiment-badge"
                :class="sentimentClass(trend.metrics.sentimentScore)"
              >
                {{ formatSentiment(trend.metrics.sentimentScore) }}
              </span>
            </div>
            <div class="trend-metrics">
              <span>Vol: {{ trend.metrics.volume.toLocaleString() }}</span>
              <span>Vel: {{ trend.metrics.velocity.toFixed(1) }}/hr</span>
              <span>Reach: {{ trend.metrics.reach.toLocaleString() }}</span>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup>
import { useQuery } from '@vue/apollo-composable'
import { gql } from '@apollo/client/core'

defineEmits(['select-trend'])

const ACTIVE_GEOS_QUERY = gql`
  query ActiveGeos {
    activeGeos {
      id
      name
      country
      timezone
      location {
        longitude
        latitude
      }
      trends {
        id
        keyword
        isActive
        metrics {
          volume
          velocity
          reach
          sentimentScore
        }
      }
    }
  }
`

const { result, loading, error } = useQuery(ACTIVE_GEOS_QUERY)

function sentimentClass(score) {
  if (score >= 0.6) return 'positive'
  if (score <= 0.3) return 'negative'
  return 'neutral'
}

function formatSentiment(score) {
  const pct = Math.round(score * 100)
  return `${pct}%`
}
</script>

<style scoped>
.trend-board {
  max-width: 860px;
  margin: 0 auto;
  padding: 24px 16px;
  font-family: system-ui, sans-serif;
}

.board-header {
  margin-bottom: 28px;
}

.board-header h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 4px;
}

.subtitle {
  color: #6b7280;
  margin: 0;
  font-size: 0.9rem;
}

.state-box {
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  font-size: 0.95rem;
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
  color: #6b7280;
}

.spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid #bae6fd;
  border-top-color: #0369a1;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.geo-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 18px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
}

.geo-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 14px;
}

.geo-header h2 {
  font-size: 1.15rem;
  font-weight: 600;
  color: #111827;
  margin: 0;
}

.geo-meta {
  font-size: 0.8rem;
  color: #9ca3af;
}

.no-trends {
  font-size: 0.85rem;
  color: #9ca3af;
  font-style: italic;
  margin: 0;
}

.trend-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.trend-item {
  padding: 12px 14px;
  border-radius: 8px;
  background: #f9fafb;
  border: 1px solid #f3f4f6;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.trend-item:hover {
  background: #eff6ff;
  border-color: #bfdbfe;
}

.trend-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.keyword {
  font-weight: 600;
  color: #1d4ed8;
  font-size: 0.95rem;
}

.sentiment-badge {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 9999px;
}

.sentiment-badge.positive {
  background: #dcfce7;
  color: #166534;
}

.sentiment-badge.neutral {
  background: #fef9c3;
  color: #854d0e;
}

.sentiment-badge.negative {
  background: #fee2e2;
  color: #991b1b;
}

.trend-metrics {
  display: flex;
  gap: 16px;
  font-size: 0.78rem;
  color: #6b7280;
}
</style>
