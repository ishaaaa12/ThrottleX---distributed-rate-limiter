# 🚀 ThrottleX - Distributed Rate Limiter & Cluster Manager

ThrottleX is a production-inspired distributed rate limiting system built using NestJS, Redis, TypeScript, and React.

The project goes beyond traditional rate limiting by implementing distributed systems concepts such as sharding, consistent hashing, replication, failover handling, leader election, dynamic cluster management, and real-time observability.

---

# ✨ Features

## Rate Limiting

* Sliding Window Rate Limiter
* Token Bucket Rate Limiter
* Redis Lua Scripts for atomic operations
* Dynamic Rate Limit Rules
* Per-user and Per-resource Limits

## Distributed Redis Cluster

* Redis Sharding
* Consistent Hashing
* Virtual Nodes
* Dynamic Shard Addition
* Dynamic Shard Removal
* Automatic Key Rebalancing

## High Availability

* Primary-Replica Replication
* Read/Write Splitting
* Health Monitoring
* Automatic Failover
* Replica Promotion

## Cluster Coordination

* Redis-based Leader Election
* Distributed Locking
* Leader-only Cluster Operations
* Safe Rebalancing and Failover

## Observability

* Request Metrics
* Top Users Analytics
* Top Resources Analytics
* Shard Metrics
* Failover History
* Leadership History
* Rebalance History
* Shard Removal History

## Dashboard

* Cluster Overview
* Leader Monitoring
* Shard Health Monitoring
* Request Statistics
* Event Timeline
* Real-time Metrics

---

# 🏗️ System Architecture

```text
                    ┌──────────────┐
                    │    Clients   │
                    └──────┬───────┘
                           │
                           ▼
                 ┌──────────────────┐
                 │    ThrottleX     │
                 │   NestJS API     │
                 └────────┬─────────┘
                          │
               Consistent Hash Ring
                          │
      ┌───────────────────┼───────────────────┐
      ▼                   ▼                   ▼

┌──────────┐       ┌──────────┐       ┌──────────┐
│ Redis A  │       │ Redis B  │       │ Redis C  │
│ Primary  │       │ Primary  │       │ Primary  │
└────┬─────┘       └────┬─────┘       └────┬─────┘
     │                  │                  │
     ▼                  ▼                  ▼
┌──────────┐       ┌──────────┐       ┌──────────┐
│ Replica  │       │ Replica  │       │ Replica  │
└──────────┘       └──────────┘       └──────────┘
```

---

# ⚙️ Tech Stack

### Backend

* NestJS
* TypeScript
* Redis
* PostgreSQL
* TypeORM
* Docker

### Frontend

* React
* TypeScript
* Axios
* Recharts
* TailwindCSS

---

# 🔄 Request Flow

1. Client sends a request.
2. Consistent Hashing determines the target Redis shard.
3. Redis Lua Script executes the rate limiting logic atomically.
4. Request is allowed or blocked.
5. Metrics are recorded.
6. Dashboard updates in real time.

---

# 📊 Cluster Management APIs

## Add Shard

```http
POST /admin/shards/add
```

Adds a new Redis shard to the cluster and updates the hash ring.

## Remove Shard

```http
DELETE /admin/shards/:nodeId
```

Safely drains and removes a shard from the cluster.

## Rebalance Cluster

```http
POST /admin/rebalance
```

Migrates keys to their correct shards after topology changes.

---

# 🛡️ Failover Process

1. Health checks continuously monitor Redis primaries.
2. Leader node detects failures.
3. Healthy replica is promoted automatically.
4. Failover event is recorded.
5. Traffic continues without manual intervention.

---

# 👑 Leader Election

ThrottleX uses Redis distributed locks for leader election.

Only the elected leader can perform:

* Failover Operations
* Cluster Rebalancing
* Shard Addition
* Shard Removal

This prevents multiple nodes from making conflicting cluster-level decisions.

---

# 📈 Metrics APIs

```http
GET /metrics/overview

GET /metrics/top-users

GET /metrics/top-resources

GET /metrics/shards

GET /metrics/failovers

GET /metrics/rebalances

GET /metrics/leadership-history

GET /metrics/shard-removals
```

---

# 🚀 Getting Started

## Clone Repository

```bash
git clone <repository-url>

cd throttle-x
```

## Start Redis Cluster

```bash
docker compose up -d
```

## Start Backend

```bash
npm install

npm run start:dev
```

Backend will run on:

```text
http://localhost:3000
```

## Start Frontend

```bash
cd frontend

npm install

npm run dev
```

Frontend will run on:

```text
http://localhost:5173
```

---

