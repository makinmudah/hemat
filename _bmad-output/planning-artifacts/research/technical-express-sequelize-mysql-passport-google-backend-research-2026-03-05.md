---
stepsCompleted: [1, 2, 3, 4, 5, 6]
inputDocuments: []
workflowType: 'research'
lastStep: 6
research_type: 'technical'
research_topic: 'express-sequelize-mysql-passport-google-backend'
research_goals: 'Replace mock/IndexedDB data with a real REST API backend for hemat PWA'
user_name: 'Mas Dian'
date: '2026-03-05'
web_research_enabled: true
source_verification: true
---

# Building a Real Backend for hemat: Comprehensive Technical Research
## Express.js + Sequelize (MySQL) + Passport Google OAuth

**Date:** 2026-03-05
**Author:** Mas Dian
**Research Type:** Technical

---

## Executive Summary

The Express.js + Sequelize (MySQL) + Passport Google OAuth stack represents one of the most battle-tested, production-proven approaches for Node.js REST API development in 2025-2026. With Node.js adoption at ~48.7% among developers (Stack Overflow 2025), and Express remaining the de-facto Node.js web framework, this stack provides maximum ecosystem support, community resources, and long-term stability for the hemat personal finance PWA backend.

The research conclusively identifies the **layered monolith architecture** (Routes → Controllers → Services → Models) as the right pattern for `hemat-api` — a focused, single-developer backend with a well-understood domain. The **Strangler Fig incremental migration** strategy safely replaces IndexedDB/Dexie feature-by-feature without breaking the running frontend at any point.

The most architecturally significant finding is the **same-domain deployment advantage**: routing `https://hemat.makinmudah.com/api` through Nginx to Express eliminates CORS entirely in production, makes HttpOnly cookie JWT transport automatic and secure, and reduces authentication complexity to near-zero compared to cross-origin approaches.

**Key Technical Findings:**
- Express 4.x + Sequelize v6 + mysql2 driver = production standard stack (2025-2026)
- Layered architecture (Routes/Controllers/Services/Models) is the correct pattern for hemat-api
- HttpOnly cookie JWT + same-domain Nginx proxy = most secure, simplest auth architecture
- Strangler Fig migration (one Redux slice at a time) = lowest-risk migration path
- CRA `setupProxy.js` + relative `/api/v1` base URL = zero environment-specific configuration

**Top Technical Recommendations:**
1. Create `hemat-api` as a separate repo; scaffold with `express-generator --no-view`
2. Use `sequelize-cli` for all schema changes — never `sync({ force: true })` in production
3. Issue JWT as HttpOnly cookie post-Google-OAuth-callback — same domain makes this seamless
4. Mount all Express routes under `/api` prefix — matches Nginx `location /api` proxy block
5. Migrate Redux slices one at a time: Wallets → Categories → Transactions → Budgets → Streaks

---

## Table of Contents

1. [Technical Research Scope Confirmation](#technical-research-scope-confirmation)
2. [Technology Stack Analysis](#technology-stack-analysis)
   - Programming Languages
   - Development Frameworks and Libraries
   - Database and Storage Technologies
   - Development Tools and Platforms
   - Cloud Infrastructure and Deployment
   - Technology Adoption Trends
3. [Integration Patterns Analysis](#integration-patterns-analysis)
   - API Design Patterns
   - Communication Protocols
   - Google OAuth2 → JWT Integration Flow
   - React Redux ↔ Express API Integration
   - Integration Security Patterns
4. [Architectural Patterns and Design](#architectural-patterns-and-design)
   - System Architecture Patterns (Layered Monolith)
   - Design Principles and Best Practices
   - Sequelize Data Architecture — hemat MySQL Schema
   - Scalability and Performance Patterns
   - Repository Structure (hemat + hemat-api)
   - Deployment and Operations Architecture (Nginx)
5. [Implementation Approaches and Technology Adoption](#implementation-approaches-and-technology-adoption)
   - Technology Adoption Strategy (Strangler Fig)
   - Step-by-step hemat-api Scaffolding
   - Testing and Quality Assurance (Jest + Supertest)
   - Deployment and Operations (PM2 + Nginx)
   - Risk Assessment and Mitigation
6. [Technical Research Recommendations](#technical-research-recommendations)
   - Implementation Roadmap (Epics 10-12)
   - Technology Stack Recommendations
   - Success Metrics

---

## Research Overview

This document is the result of a 6-step technical research process covering the full stack required to add a real backend to the hemat personal finance PWA. Research spans technology selection, integration patterns, architectural decisions, MySQL schema design, incremental migration strategy from IndexedDB to REST API, and production deployment via Nginx reverse proxy. All findings are verified against current (2025-2026) web sources.

_See Executive Summary above for key findings. See Section 6 for the Implementation Roadmap._

---

## Technical Research Scope Confirmation

**Research Topic:** Express.js + Sequelize (MySQL) + Passport Google OAuth — Backend for hemat PWA
**Research Goals:** Replace mock/IndexedDB data with a real REST API backend; migrate frontend (React CRA + Redux + Ant Design) to consume live API

**Technical Research Scope:**

- Architecture Analysis - design patterns, frameworks, system architecture
- Implementation Approaches - development methodologies, coding patterns
- Technology Stack - languages, frameworks, tools, platforms
- Integration Patterns - APIs, protocols, interoperability
- Performance Considerations - scalability, optimization, patterns

**Research Methodology:**

- Current web data with rigorous source verification
- Multi-source validation for critical technical claims
- Confidence level framework for uncertain information
- Comprehensive technical coverage with architecture-specific insights

**Scope Confirmed:** 2026-03-05

---

## Technology Stack Analysis

### Programming Languages

Node.js (JavaScript/TypeScript) is the dominant runtime for building REST APIs with Express.js. JavaScript remains the primary language for Express backends, while TypeScript adoption is rapidly growing for its type safety and better IDE support — particularly in larger teams or when strict data modeling with Sequelize is needed.

_Popular Languages: JavaScript (Node.js), TypeScript (Node.js)_
_Emerging Languages: TypeScript gaining rapid adoption for Express + Sequelize projects due to strict typing with model definitions_
_Language Evolution: TypeScript decorators and strict mode improving Sequelize model declarations_
_Performance Characteristics: Node.js event loop is well-suited for I/O-heavy REST APIs; not ideal for CPU-intensive operations_
_Source: [Build a Node.js REST APIs with Express, Sequelize & SQL Server (2025 Guide)](https://javascript.plainenglish.io/build-a-node-js-rest-apis-with-express-sequelize-sql-server-2025-guide-557887476773)_

### Development Frameworks and Libraries

**Express.js** remains the most widely used Node.js web framework for REST APIs. `express-generator` scaffolds the base app structure quickly. Key middleware additions for production:

| Package | Purpose |
|---|---|
| `express` | Core HTTP framework |
| `helmet` | Security HTTP headers |
| `cors` | Cross-Origin Resource Sharing (dev only) |
| `dotenv` | Environment variable management |
| `morgan` | HTTP request logging |
| `express-session` | Session management for Passport OAuth callback |
| `passport` | Authentication middleware |
| `passport-google-oauth20` | Google OAuth2 strategy |
| `passport-jwt` | JWT verification strategy |
| `jsonwebtoken` | JWT signing/verification |
| `sequelize` | ORM for MySQL |
| `mysql2` | MySQL driver (required by Sequelize) |
| `sequelize-cli` | Migrations & seeders CLI |

_Major Frameworks: Express 4.x (stable LTS), Express 5.x (released 2024, async-native)_
_Micro-frameworks: Fastify as alternative for higher throughput; Koa for middleware chaining_
_Evolution Trends: Express 5 released with async error handling; Fastify growing as high-performance alternative_
_Ecosystem Maturity: Extremely mature — Sequelize v6 is stable with strong community support_
_Source: [Node.js Rest APIs example with Express, Sequelize & MySQL - BezKoder](https://www.bezkoder.com/node-js-express-sequelize-mysql/), [Best Practices for Integrating MySQL with Express.js Using Sequelize](https://moldstud.com/articles/p-top-tips-for-mysql-and-expressjs-with-sequelize)_

### Database and Storage Technologies

**MySQL** with **Sequelize v6** ORM is the chosen stack. Sequelize v6 is the current stable version supporting MySQL via the `mysql2` driver.

**Connection Pooling (Sequelize v6):**
```js
new Sequelize(DB, USER, PASS, {
  dialect: 'mysql',
  pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
});
```

**Migrations** managed via `sequelize-cli`:
- `npx sequelize-cli migration:generate --name create-users`
- `npx sequelize-cli db:migrate`
- `npx sequelize-cli db:migrate:undo`

Sequelize v7 (alpha) introduces TypeScript-first models, but v6 remains the production standard in 2025-2026.

_Relational Databases: MySQL 8.x (primary), PostgreSQL (common alternative)_
_NoSQL Databases: Not applicable for this stack; IndexedDB (Dexie) is being replaced_
_In-Memory Databases: Redis recommended for session storage in production (vs. in-memory express-session)_
_Data Warehousing: Not in scope_
_Source: [Connection Pool | Sequelize](https://sequelize.org/docs/v6/other-topics/connection-pool/), [Migrations | Sequelize](https://sequelize.org/docs/v6/other-topics/migrations/)_

### Development Tools and Platforms

| Tool | Purpose |
|---|---|
| `nodemon` | Auto-restart on file changes (dev) |
| `sequelize-cli` | DB migration & seeder management |
| `dotenv` | .env config management |
| `eslint` | Code quality linting |
| `jest` / `supertest` | API testing |
| MySQL Workbench / DBeaver | Database GUI |
| Postman / Insomnia | API endpoint testing |

_IDE and Editors: VS Code with REST Client, ESLint, Sequelize plugins_
_Version Control: Git with feature branches per epic/story_
_Build Systems: No build step required for JS; ts-node for TypeScript_
_Testing Frameworks: Jest + supertest for integration tests against Express routes_
_Source: [Setup a REST API with Sequelize and Express.js](https://medium.com/valtech-ch/setup-a-rest-api-with-sequelize-and-express-js-fae06d08c0a7)_

### Cloud Infrastructure and Deployment

- **Development**: localhost:3000 (React CRA) + localhost:5000 (Express) + localhost:3306 (MySQL)
- **Production**: Single server behind Nginx — `https://hemat.makinmudah.com` (frontend) + `https://hemat.makinmudah.com/api` (backend)
- **Containerization**: Docker Compose for local dev (Node + MySQL containers) is optional but recommended

_Major Cloud Providers: VPS (DigitalOcean, Linode) with Nginx reverse proxy; managed MySQL on same server or AWS RDS_
_Container Technologies: Docker Compose for dev environment parity_
_Serverless Platforms: Not ideal for Sequelize/session-based auth (connection pooling issues in FaaS)_
_Source: [Using Sequelize in AWS Lambda](https://sequelize.org/docs/v6/other-topics/aws-lambda/) (notes connection pool caveats in serverless)_

### Technology Adoption Trends

- **Express 5** (released 2024): Async-native error handling
- **Sequelize v7**: TypeScript-first rewrite in progress; v6 remains production standard
- **JWT over Sessions**: Stateless JWTs preferred for scalable APIs; session used only for the OAuth redirect flow, JWT issued post-auth
- **passport-google-oauth20** is the actively maintained package (replaces the older `passport-google-oauth`)
- **MySQL2** (not `mysql`) is the required driver — faster, Promise-based, mandatory for Sequelize MySQL dialect

_Source: [passport-google-oauth20 | Passport.js](https://www.passportjs.org/packages/passport-google-oauth20/), [Integrating Google OAuth 2.0 with JWT in Node.js + TypeScript](https://dev.to/fatihguzel/integrating-google-oauth-20-with-jwt-in-a-nodejs-typescript-app-using-passportjs-3ij)_

---

## Integration Patterns Analysis

### API Design Patterns

The hemat backend will follow **RESTful resource-based routing** with URL path versioning, mounted under `/api`:

```
https://hemat.makinmudah.com/api/v1/transactions
https://hemat.makinmudah.com/api/v1/wallets
https://hemat.makinmudah.com/api/v1/categories
https://hemat.makinmudah.com/api/v1/budgets
https://hemat.makinmudah.com/api/v1/auth/google
https://hemat.makinmudah.com/api/v1/auth/google/callback
```

**Error Response Standard:**
```json
{
  "status": "error",
  "code": 400,
  "message": "Validation failed",
  "errors": [{ "field": "amount", "message": "Must be a positive number" }]
}
```

**Success Response Standard:**
```json
{
  "status": "success",
  "data": { ... },
  "meta": { "page": 1, "total": 42 }
}
```

_Source: [REST API Design Best Practices | FreeCodeCamp](https://www.freecodecamp.org/news/rest-api-design-best-practices-build-a-rest-api/), [REST API Design Best Practices 2026](https://sesamedisk.com/rest-api-design-best-practices/)_

### Communication Protocols

- **HTTP/HTTPS**: HTTPS in production via Nginx SSL termination. HTTP internally (Nginx → Express).
- **JSON**: Sole data exchange format
- **Same-domain in production**: No CORS needed — frontend and API share `hemat.makinmudah.com`
- **CORS in development only**: CRA (:3000) → Express (:5000) requires CORS or CRA proxy

_Source: [From Zero to Production: Building a REST API with Node.js and Express](https://dev.to/m-a-h-b-u-b/from-zero-to-production-building-a-rest-api-with-nodejs-and-express-1el6)_

### Google OAuth2 → JWT Integration Flow

```
1. Frontend → GET https://hemat.makinmudah.com/api/v1/auth/google
2. Express → passport.authenticate('google', { scope: ['profile', 'email'] })
3. Google → redirects to /api/v1/auth/google/callback with code
4. Express callback → verify/create User in MySQL via Sequelize
5. Express → jwt.sign({ userId, email }) → set as HttpOnly cookie
6. Express → redirect to https://hemat.makinmudah.com/auth/success
7. Frontend reads JWT from HttpOnly cookie (automatic — same domain)
8. All subsequent API calls → cookie sent automatically (same-origin)
9. Protected routes → passport.authenticate('jwt', { session: false })
```

**Same-domain benefit**: Since frontend and API share `hemat.makinmudah.com`, HttpOnly cookies work seamlessly with no `credentials: 'include'` or CORS `credentials` config needed in production.

**Google OAuth callback URLs to register:**
- Development: `http://localhost:5000/api/v1/auth/google/callback`
- Production: `https://hemat.makinmudah.com/api/v1/auth/google/callback`

_Source: [Google OAuth2 with JWT in Express.js](https://medium.com/@martinstojanovic96/google-oauth2-with-jwt-in-express-js-b4f071bfed89)_

### React Redux ↔ Express API Integration

**Replacing Dexie/IndexedDB calls with Axios:**

```js
// OLD: Dexie
const transactions = await db.transactions.toArray();

// NEW: Axios + Redux Thunk
export const fetchTransactions = () => async (dispatch) => {
  dispatch(setLoading(true));
  const { data } = await api.get('/api/v1/transactions');
  dispatch(setTransactions(data.data));
};
```

**Axios instance — same base URL in all environments (path-relative):**
```js
// src/services/api.js
const api = axios.create({
  baseURL: '/api/v1',   // works in both dev (via proxy) and prod (same domain)
  withCredentials: true // sends HttpOnly cookie automatically
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) store.dispatch(logout());
    return Promise.reject(err);
  }
);
```

**Dev proxy (CRA `src/setupProxy.js`) — routes `/api` to Express:**
```js
const { createProxyMiddleware } = require('http-proxy-middleware');
module.exports = function(app) {
  app.use('/api', createProxyMiddleware({
    target: 'http://localhost:5000',
    changeOrigin: true
  }));
};
```

> **No `REACT_APP_API_URL` env var needed** — using `/api/v1` as base URL works in both dev (via CRA proxy) and production (via Nginx reverse proxy). This simplifies configuration significantly.

_Source: [Managing Authentication Tokens with Axios Interceptor in React-Redux](https://www.blog.brightcoding.dev/2023/10/09/managing-authentication-tokens-with-axios-interceptor-in-a-react-redux-application/), [Proxying API Requests in Development | CRA](https://create-react-app.dev/docs/proxying-api-requests-in-development/)_

### System Interoperability — Data Migration Strategy

1. **Schema parity**: Sequelize models mirror existing Dexie table structures
2. **User identity**: New `users` table keyed by Google OAuth `googleId` + `email`
3. **Foreign keys**: All user data references `userId` — multi-user from day one
4. **No data migration needed**: IndexedDB data is ephemeral/demo — fresh start with MySQL
5. **Redux slice refactoring**: Each feature slice's thunks replace `db.*` calls with `api.*` calls

### Integration Security Patterns

| Concern | Solution |
|---|---|
| Auth | Passport Google OAuth2 → JWT (HttpOnly cookie) |
| Route protection | `passport-jwt` strategy, `{ session: false }` |
| CORS | Dev only — `cors` with `origin: 'http://localhost:3000'` |
| Secrets | `.env` via `dotenv`, never committed |
| SQL injection | Sequelize parameterized queries (automatic) |
| XSS | HttpOnly cookie prevents JS token access |
| CSRF | SameSite=Lax cookie (same-domain production = no CSRF risk) |
| Helmet | Security headers on all responses |
| HTTPS | Nginx handles SSL termination in production |

_Source: [Mastering Authentication in Express with Passport.js Strategies](https://leapcell.io/blog/mastering-authentication-in-express-with-passport-js-strategies)_

---

## Architectural Patterns and Design

### System Architecture Patterns

**Pattern: Layered (N-Tier) Monolith per repo**

Two separate repositories, each a focused layered application:

```
hemat/          ← React CRA frontend (existing)
hemat-api/      ← Express backend (new)
```

**hemat-api internal structure:**
```
hemat-api/
├── src/
│   ├── routes/          # Route definitions per resource
│   ├── controllers/     # HTTP request/response handlers
│   ├── services/        # Business logic layer
│   ├── models/          # Sequelize model definitions + associations
│   ├── migrations/      # Sequelize CLI migration files
│   ├── seeders/         # Sequelize CLI seeder files
│   ├── middlewares/     # Auth, error, validation middleware
│   └── config/          # DB config, passport config
├── app.js               # Express app setup + route mounting
├── server.js            # Entry point (listen)
├── .env                 # Environment variables (git-ignored)
├── .sequelizerc         # Sequelize CLI path config
└── package.json
```

**Layer responsibilities:**
- **Routes**: Define paths, attach middleware and controller. No logic.
- **Controllers**: Extract req params, call service, shape HTTP response. No DB queries.
- **Services**: Domain rules (e.g. "can't delete wallet with active transactions"). No HTTP.
- **Models**: Sequelize definitions, associations, hooks. No business logic.

_Source: [Bulletproof node.js project architecture](https://dev.to/santypk4/bulletproof-node-js-project-architecture-4epf), [Layered Architecture in Node.js and Express](https://codearchitecture.in/stories/layered-architecture-in-nodejs-and-express-class-based-design-dependency-injection-and-best-practices)_

### Design Principles and Best Practices

- **Thin Controllers**: HTTP concerns only — call service, return response
- **Centralized error handling**: One `errorMiddleware` at the end of the Express chain
- **Environment-based config**: All secrets in `.env`, never hardcoded
- **Validation layer**: `express-validator` or `joi` in controllers before calling services

```js
// Thin controller example
const getTransactions = async (req, res, next) => {
  try {
    const transactions = await transactionService.getByUser(req.user.id);
    res.json({ status: 'success', data: transactions });
  } catch (err) {
    next(err);
  }
};
```

_Source: [Best Way to Structure an Express.js App: Modular vs Layered Approach](https://medium.com/@branimir.ilic93/express-js-best-practices-modular-vs-layered-approach-for-medium-and-large-appsintroduction-626e61cc908d)_

### Sequelize Data Architecture — hemat MySQL Schema

```
User (googleId, email, name, avatar)
  hasMany → Wallet
  hasMany → Category
  hasMany → Transaction
  hasMany → Budget
  hasOne  → Streak

Wallet (userId FK, name, type, balance, currency, icon, color)
  belongsTo → User
  hasMany   → Transaction

Category (userId FK, name, icon, color, type: income|expense)
  belongsTo → User
  hasMany   → Transaction
  hasMany   → Budget

Transaction (userId FK, walletId FK, categoryId FK, amount, type, date, note, rating, receiptImage)
  belongsTo → User
  belongsTo → Wallet
  belongsTo → Category

Budget (userId FK, categoryId FK, amount, period, startDate, endDate)
  belongsTo → User
  belongsTo → Category

Streak (userId FK, currentStreak, longestStreak, lastEntryDate, badges JSON)
  belongsTo → User
```

_Source: [Sequelize Associations | Official Docs](https://sequelize.org/docs/v6/core-concepts/assocs/), [Sequelize One-to-Many with Node.js & MySQL](https://www.bezkoder.com/sequelize-associate-one-to-many/)_

### Scalability and Performance Patterns

1. **Connection pooling**: Sequelize pool `max: 5` sufficient for MVP
2. **Pagination**: All list endpoints support `?page=1&limit=20`
3. **Indexed columns**: `transactions.date`, `transactions.userId` for dashboard queries
4. **Eager loading**: Use Sequelize `include` to avoid N+1 queries
   ```js
   Transaction.findAll({
     where: { userId },
     include: [{ model: Category }, { model: Wallet }],
     order: [['date', 'DESC']],
     limit: 20, offset: 0
   });
   ```

_Source: [Build Scalable REST APIs with Node.js and Express](https://nareshit.com/blogs/build-scalable-rest-apis-nodejs-express)_

### Deployment and Operations Architecture

**Domain convention (confirmed):**
| Environment | Frontend | Backend API |
|---|---|---|
| Development | `http://localhost:3000` | `http://localhost:5000/api` |
| Production | `https://hemat.makinmudah.com` | `https://hemat.makinmudah.com/api` |

**Production — Nginx reverse proxy (single server, path-based routing):**

```nginx
server {
    server_name hemat.makinmudah.com;

    # Frontend — React CRA build (static)
    location / {
        root /var/www/hemat/build;
        try_files $uri /index.html;
    }

    # Backend — proxy /api/* to Express :5000
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Express app.js — routes mounted at `/api` prefix:**
```js
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/transactions', authenticate, transactionRoutes);
app.use('/api/v1/wallets', authenticate, walletRoutes);
app.use('/api/v1/categories', authenticate, categoryRoutes);
app.use('/api/v1/budgets', authenticate, budgetRoutes);
```

**Key production advantage**: Same domain → no CORS needed → HttpOnly cookies work automatically → simpler, more secure auth.

**Development advantage of CRA proxy**: The Axios base URL `/api/v1` works identically in both dev and production — zero environment-specific API URL configuration required.

_Source: [Node.js Architecture and Best Practices](https://www.simform.com/blog/node-js-architecture-best-practices/)_

---

## Implementation Approaches and Technology Adoption

### Technology Adoption Strategy — Strangler Fig (Incremental Migration)

Rather than a big-bang rewrite, hemat's migration from IndexedDB to REST API follows the **Strangler Fig pattern** — incrementally replacing Dexie calls feature-by-feature while the app remains functional throughout.

**Migration order by dependency (bottom-up):**

```
Phase 1: Backend foundation
  → hemat-api repo scaffolded, DB connected, auth working
  → Google OAuth login functional end-to-end

Phase 2: Core data resources (feature-by-feature)
  → Wallets API → replace walletSlice Dexie calls
  → Categories API → replace categorySlice Dexie calls
  → Transactions API → replace transactionSlice Dexie calls (largest)

Phase 3: Derived features
  → Budgets API → replace budgetSlice Dexie calls
  → Insights/Analytics → computed from MySQL queries
  → Streaks API → replace streakSlice Dexie calls

Phase 4: Cleanup
  → Remove Dexie dependency entirely
  → Remove db.js and all IndexedDB init code
  → Remove dummy data seeders from frontend
```

**Key principle**: Each phase leaves the app in a working state. Dexie is replaced wholesale per slice — no parallel data sources needed.

_Source: [Incremental Migrations with Microfrontends | Vercel](https://vercel.com/kb/guide/incremental-migrations-with-microfrontends)_

### Development Workflows and Tooling

**Step-by-step hemat-api scaffolding:**

```bash
# 1. Scaffold Express app
npx express-generator hemat-api --no-view
cd hemat-api && npm install

# 2. Install production dependencies
npm install sequelize mysql2 passport passport-google-oauth20 passport-jwt \
  jsonwebtoken express-session cors helmet morgan dotenv express-validator

# 3. Install dev dependencies
npm install --save-dev nodemon sequelize-cli jest supertest

# 4. Initialize Sequelize CLI
npx sequelize-cli init
# Creates: config/, migrations/, models/, seeders/

# 5. Create database
npx sequelize-cli db:create

# 6. Generate models + migrations
npx sequelize-cli model:generate --name User \
  --attributes googleId:string,email:string,name:string,avatar:string

npx sequelize-cli model:generate --name Wallet \
  --attributes userId:integer,name:string,type:string,balance:decimal,currency:string,icon:string,color:string

npx sequelize-cli model:generate --name Category \
  --attributes userId:integer,name:string,icon:string,color:string,type:string

npx sequelize-cli model:generate --name Transaction \
  --attributes userId:integer,walletId:integer,categoryId:integer,amount:decimal,type:string,date:date,note:string,rating:integer

npx sequelize-cli model:generate --name Budget \
  --attributes userId:integer,categoryId:integer,amount:decimal,period:string,startDate:date,endDate:date

npx sequelize-cli model:generate --name Streak \
  --attributes userId:integer,currentStreak:integer,longestStreak:integer,lastEntryDate:date,badges:json

# 7. Run migrations
npx sequelize-cli db:migrate
```

_Source: [Build Your First API With Express Generator, Sequelize and CLI](https://medium.com/swlh/build-your-first-api-with-express-generator-sequelize-and-cli-2f7494cc517b), [Getting Started with Sequelize CLI](https://www.zipy.ai/blog/sequelize-cli-guide)_

### Testing and Quality Assurance

**Jest + Supertest** is the standard testing stack for Express APIs:

```js
// tests/transactions.test.js
const request = require('supertest');
const app = require('../app');

describe('GET /api/v1/transactions', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/api/v1/transactions');
    expect(res.statusCode).toBe(401);
  });

  it('returns transactions for authenticated user', async () => {
    const res = await request(app)
      .get('/api/v1/transactions')
      .set('Cookie', `token=${validJwt}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('success');
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
```

**Test priorities for hemat-api:**
1. Auth middleware — unauthenticated requests return 401
2. CRUD per resource — happy path + validation errors
3. Foreign key scoping — users access only their own data
4. Sequelize associations — eager-loaded relations returned correctly

_Source: [NodeJS RESTful API Testing With Jest and Supertest](https://medium.com/@palrajesh/nodejs-restful-api-testing-with-jest-and-supertest-490d636fe71), [Building A Scalable API Testing Framework With Jest And SuperTest](https://www.velotio.com/engineering-blog/scalable-api-testing-framework-with-jest-and-supertest)_

### Deployment and Operations Practices

**Production stack: PM2 + Nginx**

```bash
npm install -g pm2
pm2 start server.js --name hemat-api
pm2 save && pm2 startup
```

**ecosystem.config.js:**
```js
module.exports = {
  apps: [{
    name: 'hemat-api',
    script: 'server.js',
    instances: 1,
    env_production: { NODE_ENV: 'production', PORT: 5000 }
  }]
};
```

**Deployment flow:**
```
Backend:  git pull → npm install → npx sequelize-cli db:migrate → pm2 reload hemat-api
Frontend: npm run build → rsync /build → /var/www/hemat/build
```

_Source: [PM2 - Production Setup with Nginx](https://pm2.keymetrics.io/docs/tutorials/pm2-nginx-production-setup), [Deploy a Node.js application with PM2 and Nginx](https://blog.tericcabrel.com/deploy-a-node-js-application-with-pm2-and-nginx/)_

### Risk Assessment and Mitigation

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Google OAuth misconfiguration | Medium | High | Register both dev + prod callback URLs in Google Console upfront |
| JWT secret leaked | Low | Critical | Strong random secret in `.env`; never commit |
| N+1 query performance | Medium | Medium | Use Sequelize `include` (eager loading) by default |
| MySQL connection exhaustion | Low | High | Pool `max: 5` sufficient; monitor with PM2 |
| CORS errors in dev | High | Low | CRA proxy eliminates CORS in dev entirely |
| Data loss during migration | None | N/A | IndexedDB data is demo/ephemeral — no production data to migrate |

---

## Technical Research Recommendations

### Implementation Roadmap

**Epic 10 — Backend Foundation (hemat-api repo)**
1. Scaffold `hemat-api` with express-generator
2. Configure Sequelize + MySQL + `.sequelizerc`
3. Generate all models + migrations; run `db:migrate`
4. Implement Passport Google OAuth2 + JWT strategy
5. Wire up Nginx reverse proxy on production server

**Epic 11 — API Resources (feature-by-feature)**
1. Wallets CRUD (`/api/v1/wallets`)
2. Categories CRUD (`/api/v1/categories`)
3. Transactions CRUD + pagination (`/api/v1/transactions`)
4. Budgets CRUD (`/api/v1/budgets`)
5. Insights/analytics endpoints (`/api/v1/insights`)
6. Streaks endpoints (`/api/v1/streaks`)

**Epic 12 — Frontend Migration (hemat repo)**
1. Add `src/setupProxy.js` + Axios instance (`src/services/api.js`)
2. Add Redux auth slice (login/logout/user state)
3. Replace each feature slice's Dexie calls with Axios calls (one slice at a time)
4. Remove Dexie dependency + `src/db.js`

### Technology Stack Recommendations

| Layer | Technology | Rationale |
|---|---|---|
| Runtime | Node.js 20 LTS | Active LTS, best Sequelize/Express support |
| Framework | Express 4.x | Stable, vast ecosystem, well-documented |
| ORM | Sequelize v6 | Production standard for MySQL, strong migration tooling |
| Database | MySQL 8.x | Confirmed requirement |
| Auth | passport-google-oauth20 + passport-jwt | Actively maintained, standard pattern |
| JWT transport | HttpOnly cookie | Most secure for same-domain SPA |
| Process manager | PM2 | Standard for Node.js production |
| Reverse proxy | Nginx | Path-based routing, SSL termination |
| Testing | Jest + Supertest | Standard for Express API testing |

### Success Metrics

| Metric | Target |
|---|---|
| All Dexie imports removed from frontend | 100% |
| API response time p95 | < 200ms |
| All CRUD endpoints covered by tests | Happy path + 401 per resource |
| Google OAuth flow working | Dev + Prod environments |
| Zero CORS errors in production | Verified via same-domain Nginx routing |
| PM2 uptime | 99.9% (auto-restart on crash) |

---

## Technical Research Conclusion

### Summary of Key Technical Findings

The research confirms that the Express.js + Sequelize (MySQL) + Passport Google OAuth stack is a sound, low-risk, well-documented choice for hemat's backend in 2025-2026. The following decisions are supported by multiple authoritative sources:

| Decision | Recommendation | Confidence |
|---|---|---|
| Framework | Express 4.x (stable LTS) | High |
| ORM | Sequelize v6 + mysql2 | High |
| Auth strategy | Google OAuth2 → JWT HttpOnly cookie | High |
| API prefix | `/api/v1/*` mounted in Express, proxied by Nginx | High |
| Repository structure | Two separate repos: `hemat` + `hemat-api` | Confirmed by user |
| Migration strategy | Strangler Fig — one Redux slice at a time | High |
| Testing | Jest + Supertest | High |
| Production ops | PM2 + Nginx on single VPS | High |

### Strategic Technical Impact

Adding a real backend transforms hemat from a local demo app into a multi-user, cloud-persisted personal finance platform. The same-domain Nginx deployment (`hemat.makinmudah.com/api`) is a particularly elegant architecture — it eliminates CORS, simplifies cookie auth, and requires zero environment-specific URL configuration in the React frontend.

### Next Steps

Following this technical research, the recommended BMAD workflow steps are:

1. **Correct Course (CC)** — formally propose Epics 10, 11, 12 to the sprint plan
2. **Create Story (CS)** — begin with Epic 10, Story 1: hemat-api scaffold + DB setup
3. **Dev Story (DS)** — implement each story in sequence

---

**Technical Research Completion Date:** 2026-03-05
**Research Period:** Comprehensive current analysis (2025-2026 sources)
**Steps Completed:** 1 (Scope) → 2 (Tech Stack) → 3 (Integration) → 4 (Architecture) → 5 (Implementation) → 6 (Synthesis)
**Source Verification:** All technical facts cited with current web sources
**Technical Confidence Level:** High — based on multiple authoritative sources

_This comprehensive technical research document serves as an authoritative reference for the hemat backend integration and provides the foundation for Correct Course and Sprint Planning workflows._
