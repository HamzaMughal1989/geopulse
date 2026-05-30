# GeoPulse — Real-Time Hyper-Local Trend Aggregator

GeoPulse is a high-performance, hyper-local trend engine built to demonstrate modern full-stack engineering paradigms outside of the traditional relational/REST ecosystem. The project aggregates and tracks real-time data signals tied to specific geographic coordinates.

This repository is structured as a **monorepo**, containing both the frontend client and backend decoupled API layer.

## 🏗️ Technical Stack

- **Frontend:** Vue 3 (Composition API, `<script setup>`), Vite, `@vue/apollo-composable`
- **Backend:** Node.js (ES Modules), Apollo Server (GraphQL Engine)
- **Database Layer:** MongoDB, Mongoose (ODM)
- **Performance Utilities:** Facebook DataLoader

---

## 🧠 Core Engineering Architecture & Trade-Offs

### 1. GraphQL Execution Efficiency & N+1 Mitigation
Exposing a highly nested graph API naturally introduces execution path vulnerabilities. If a client queries `activeGeos` and requests the nested `trends` for each location, a naive resolver architecture will trigger $N+1$ discrete database round-trips. 

To solve this, this backend utilizes the **DataLoader pattern** hooked directly into the Node.js event loop (`process.nextTick()`). Individual, concurrent document requests are batched dynamically across a single tick and collapsed into a single, highly efficient MongoDB `$in` operation—reducing network overhead and avoiding database connection thrashing.

### 2. Hybrid Data Modeling (Embedding vs. Referencing)
Moving away from rigid relational normalization (SQL Server), the database architecture evaluates data access patterns to minimize structural complexity:
- **Referencing:** Used for spatial `Geo` collections where data is relatively static and contains geospatial coordinates indexed via a native `2dsphere` index.
- **Embedding:** High-velocity telemetry `Signal` subdocuments are embedded directly within their parent `Trend` documents. Because signals are never queried in isolation and are atomically bounded to a specific trend, embedding guarantees **data locality** (single disk reads) and enables atomic updates at the document level without needing heavy multi-document transactions.

### 3. Declarative Reactivity & State Hydration
To eliminate frontend race conditions caused by rapid user actions (e.g., clicking multiple trends before the previous network requests finish), the client discards imperative fetching logic. It pairs **Apollo Client's local memory cache** directly with **Vue 3’s Proxy-based reactivity system**. API variables are handled as reactive refs; stale or out-of-order responses are natively intercepted and discarded by the Apollo lifecycle hooks, guaranteeing exact state UI synchronization.

---

## 🚀 Getting Started Locally

### Prerequisites
- Node.js (v20+ LTS)
- Docker Desktop

### 1. Database Setup
Spin up the isolated MongoDB container with authentication enabled:

```bash
docker run --name geopulse-db -d -p 27017:27017 -v mongo-data:/data/db -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password123 mongodb/mongodb-community-server:latest
```

### 2. Backend Initialization
```bash
cd server
npm install
npm run seed  # Populates core geospatial documents
npm run dev   # Starts Apollo Server on http://localhost:4000/
```

### 3. Frontend Initialization
```bash
cd ../client
npm install
npm run dev   # Starts Vite Dev Server
```