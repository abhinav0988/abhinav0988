-- Additive; existing data and IDs are preserved. Explicit role prevents double counting.
ALTER TABLE study_topics ADD COLUMN planning_role TEXT NOT NULL DEFAULT 'standalone'
 CHECK(planning_role IN ('standalone','day','rollup','reference'));
-- Classify only the exact imported master and known phases/subjects in accounts with that master.
UPDATE study_topics SET planning_role='rollup'
WHERE name IN ('30-Day SDE-2 Backend Interview Preparation',
 'Phase 1: Programming and Backend Fundamentals','Phase 2: Advanced Backend and Databases',
 'Phase 3: Distributed Systems and Production','Phase 4: Advanced Applications and Interview Preparation',
 'Phase 5: Final Mock and Revision')
AND EXISTS (SELECT 1 FROM study_topics m WHERE m.user_id=study_topics.user_id AND m.name='30-Day SDE-2 Backend Interview Preparation');
UPDATE study_topics SET planning_role='reference'
WHERE name IN ('Syllabus: REST API','Syllabus: Authentication & Security','Syllabus: AWS','Syllabus: DSA',
 'Syllabus: Frontend (React/HTML/CSS)','Syllabus: Git & GitHub','Syllabus: JavaScript',
 'Syllabus: Linux','Syllabus: Microservices','Syllabus: MongoDB','Syllabus: Next.js','Syllabus: Node.js',
 'Syllabus: Payment Systems','Syllabus: Python','Syllabus: RabbitMQ','Syllabus: Redis',
 'Syllabus: Swagger / OpenAPI','Syllabus: Socket.IO & WebSocket','Syllabus: SQL & PostgreSQL',
 'Syllabus: System Design','Syllabus: TypeScript')
AND EXISTS (SELECT 1 FROM study_topics m WHERE m.user_id=study_topics.user_id AND m.name='30-Day SDE-2 Backend Interview Preparation');
UPDATE study_topics SET planning_role='day'
WHERE name IN ('Day 01 — Arrays, Complexity, JS Fundamentals, Git Basics, Linux Basics, URL Shortener intro',
 'Day 02 — Arrays II, Strings intro, Hashing, JS Functions/Closures, Express intro, REST HTTP',
 'Day 03 — Strings, Two Pointers intro, TypeScript Fundamentals, Node Architecture, Event Loop intro',
 'Day 04 — Sliding Window, Sorting, Promises/Async, Express REST CRUD, API Design',
 'Day 05 — Prefix Sum, Binary Search intro, Node Async Patterns, Streams intro, API Reliability',
 'Day 06 — Sorting practice, Combinatorics counting pairs, TS Generics/Utility types, Git Branching, Linux Processes',
 'Day 07 — Week 1 Assessment and Spaced Revision',
 'Day 08 — Linked Lists; SQL & PostgreSQL Fundamentals; REST Data Modeling',
 'Day 09 — Stack & Queue; MongoDB Fundamentals & CRUD; Mongoose Intro',
 'Day 10 — Recursion & Binary Search Advanced; SQL Indexes & Optimization; Aggregation Intro',
 'Day 11 — Binary Trees; Mongo Aggregation & Transactions; ACID',
 'Day 12 — BST; Redis Caching Strategies; Rate Limiting',
 'Day 13 — Heap Intro + Tree Revision; RabbitMQ Fundamentals; Authentication JWT',
 'Day 14 — Week 2 Assessment: Backend + Databases',
 'Day 15 — Graphs BFS/DFS; Microservices Fundamentals; Service Decomposition',
 'Day 16 — Heap & Priority Queue; API Gateway; Load Balancing',
 'Day 17 — Greedy & Backtracking; Distributed Caching; Circuit Breaker',
 'Day 18 — DP I (1D); RabbitMQ Reliability; Socket.IO & WebSocket',
 'Day 19 — DP II (Grids/Knapsack); AWS Core for Backend; Docker Basics',
 'Day 20 — Graph Algorithms (Topo/Dijkstra); Observability; CI/CD; Saga/Outbox',
 'Day 21 — Week 3 Assessment: System Design & Distributed Systems',
 'Day 22 — Advanced DSA Patterns (Monotonic Stack / Intervals); Payment Lifecycle & Idempotency',
 'Day 23 — Trie & Bit Manipulation; Coupon / Discount / Promotion Engine',
 'Day 24 — Union Find + Intervals Revision; Wallet, Ledger, Refunds, Reconciliation',
 'Day 25 — Advanced Patterns Revision; React + HTML/CSS for Full-Stack Interviews',
 'Day 26 — DP / Graph Light Revision; Next.js; Python Essentials for Interviews',
 'Day 27 — HLD + LLD Deep Dive; Project Storytelling; Behavioral Prep Intro',
 'Day 28 — Complete Technical Assessment (Week 4)',
 'Day 29 — Full Mock Interview Day',
 'Day 30 — Final Revision & Interview Readiness')
AND EXISTS (SELECT 1 FROM study_topics m WHERE m.user_id=study_topics.user_id AND m.name='30-Day SDE-2 Backend Interview Preparation');
CREATE TABLE learning_curricula (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 import_key TEXT NOT NULL,
 title TEXT NOT NULL,
 content_hash TEXT NOT NULL,
 manifest_json TEXT NOT NULL CHECK(json_valid(manifest_json)),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,import_key)
);
CREATE TABLE learning_drill_drafts (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 drill_key TEXT NOT NULL,
 language TEXT NOT NULL,
 draft TEXT NOT NULL,
 self_score INTEGER CHECK(self_score BETWEEN 0 AND 30),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,drill_key)
);
CREATE TABLE learning_reviews (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 concept TEXT NOT NULL,
 prompt TEXT NOT NULL,
 answer TEXT NOT NULL,
 due_date TEXT NOT NULL,
 step INTEGER NOT NULL DEFAULT 0,
 version INTEGER NOT NULL DEFAULT 0,
 updated_at INTEGER NOT NULL
);
CREATE INDEX idx_learning_reviews_due ON learning_reviews(user_id,due_date);
