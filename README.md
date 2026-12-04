# Project Change Desk

Project Change Desk is a multi-tenant web application for real-estate developers. A designer uploads a revised project brief. The server compares it with the previous version, records only differences that can be traced back to the documents, and leaves every change pending. A reviewer in the same organisation approves or rejects each change. Marketing and Sales then see the approved items that affect their department, with an in-app notification created at approval time.

Two fictional organisations are seeded so tenant isolation can be demonstrated with one codebase:

| Organisation | Project | People |
| --- | --- | --- |
| Organisation Alpha | Cedar Heights | Designer, Reviewer, Marketing |
| Organisation Beta | Maple Court | Reviewer |

## Features

- Email and password sign-in with bcrypt hashes and short-lived JWTs
- Roles: Designer, Reviewer, Marketing, Sales
- Organisation isolation on every protected query
- Project briefs stored as immutable versions (TXT and text-based PDF)
- Comparison of two versions through the OpenAI API, with schema and evidence checks
- Per-change approval or rejection, with an append-only decision history
- Department notifications created only after approval
- Role-specific desks, search, filters, and organisation settings
- Automated tests that do not call the paid model API

## Technology

- Frontend: React, Vite, TypeScript, Tailwind CSS, shadcn-style Radix components, React Router, TanStack Query, Axios, React Hook Form, Zod, Lucide
- Backend: Node.js, Express, TypeScript, Mongoose, JWT, bcrypt, Zod, Multer, OpenAI Node SDK
- Data: MongoDB Atlas
- Tests: Vitest, Supertest, React Testing Library, MongoDB Memory Server
- Hosting: Vercel for the client, Render for the API

## Architecture

```mermaid
flowchart LR
  subgraph clients [Browsers]
    Designer[Designer]
    Reviewer[Reviewer]
    Teams[Marketing and Sales]
  end
  Designer --> Web[React client]
  Reviewer --> Web
  Teams --> Web
  Web --> API[Express API]
  API --> Guard[JWT plus role checks]
  Guard --> Scope[organisationId from the user record]
  Scope --> DB[(MongoDB)]
  Scope --> Model[OpenAI comparison]
  Model --> Check[Zod and evidence checks]
  Check --> DB
  Reviewer --> Decision[Approval record]
  Decision --> Notes[Department notifications]
```

The browser never receives the OpenAI key, the JWT secret, or the database URI. The client sends a bearer token. The API loads the user from MongoDB and uses that user's `organisationId` and `role`. An organisation id in a request body is ignored.

## Data model

```mermaid
erDiagram
  Organisation ||--o{ User : employs
  Organisation ||--o{ Project : owns
  Project ||--o{ DocumentVersion : versions
  Project ||--o{ ChangeComparison : comparisons
  ChangeComparison ||--o{ DetectedChange : finds
  DetectedChange ||--o{ Approval : decisions
  DetectedChange ||--o{ Notification : notifies
  User ||--o{ Notification : receives
```

Collections:

- `organisations` — name, slug, logo, colour, approval settings
- `users` — name, email, password hash, role, organisation
- `projects` — name, code, description, organisation, creator
- `documentversions` — immutable extracted text and metadata
- `changecomparisons` — pair of versions, status, engine, error
- `detectedchanges` — grounded difference, departments, impact, status
- `approvals` — one stored decision per review action
- `notifications` — department notice after approval

Indexes include a unique organisation slug, a unique user email, a unique project code inside an organisation, a unique version number inside a project, a unique comparison for a version pair, and compound indexes that start with `organisationId`.

## Installation

Requirements: Node.js 20 or newer, and a MongoDB Atlas cluster (or another replica set). Transactions are used when a reviewer decides, so a standalone MongoDB server is not sufficient. Atlas provides a replica set.

```powershell
cd "C:\Users\nanip\Desktop\Project Change Desk"
npm install
npm install --prefix server
npm install --prefix client
copy server\.env.example server\.env
copy client\.env.example client\.env
```

Edit `server/.env`. Do not commit it.

```text
PORT=5000
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.mongodb.net/project-change-desk?retryWrites=true&w=majority
JWT_SECRET=a-long-random-string
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

In Atlas, allow your current IP address. Render's outbound addresses must be allowed before a deployed API can connect.

`client/.env`:

```text
VITE_API_BASE_URL=http://localhost:5000/api
```

The frontend environment has no secrets.

## Seed users

```powershell
npm run seed
```

The script upserts both organisations, the four users, Cedar Heights, Maple Court, and the sample briefs in `sample-documents/`. Existing document versions are never overwritten.

These passwords are for local development only. The database stores bcrypt hashes, not the password.

| Email | Password | Role |
| --- | --- | --- |
| alpha.designer@example.com | Demo@123 | Designer |
| alpha.reviewer@example.com | Demo@123 | Reviewer |
| alpha.marketing@example.com | Demo@123 | Marketing |
| beta.reviewer@example.com | Demo@123 | Reviewer |

There is no seeded Sales user. The Sales role, desk, and API filter are implemented and apply as soon as a Sales user exists in an organisation.

To replay the review from a blank queue, clear comparisons, decisions, and notifications without touching the briefs:

```powershell
npm run reset:reviews
```

## Run the application

```powershell
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000/api/health

Run them separately if you prefer:

```powershell
npm run dev --prefix server
npm run dev --prefix client
```

## Tests

```powershell
npm test
```

Backend tests use an in-memory replica set and never call OpenAI. They cover:

1. Beta cannot read an Alpha project or document.
2. A designer receives 403 when trying to approve.
3. A reviewer approval stores history and creates a Marketing notification. Rejected changes stay out of the approved feed.
4. A mocked model payload is accepted only when the evidence is present in the source briefs. Malformed and invented output is rejected.

The client tests cover role routing, the login form, and impact labels.

## OpenAI

Set `OPENAI_API_KEY` and `OPENAI_MODEL` on the server. The official Node SDK is used only from the API. The comparison prompt asks for JSON. The response is parsed and checked with Zod. Each old value and excerpt must occur in the old document, and each new value and excerpt must occur in the new document. Unchanged fields are dropped. If every returned item fails that check, the comparison is marked `FAILED` and can be retried without creating a second comparison record.

If `OPENAI_API_KEY` is empty and `NODE_ENV` is `development`, the API records a line-level diff of `Label: value` rows and runs that diff through the same evidence checks. The comparison is labelled `DEVELOPMENT_DIFF` in the interface. A failed model call is not silently replaced with that diff. In production, a missing key returns an error and the comparison stays `FAILED`.

Suggested model: `gpt-4o-mini`, temperature 0.1, output budget about 2,500 tokens, request timeout 45 seconds. The client waits up to two minutes.

### Cost estimate

Approximate input tokens as characters divided by 4, for the prompt plus both documents. Approximate output tokens the same way from the JSON response. Multiply by the current per-million-token prices on the OpenAI pricing page. The sample Cedar Heights briefs are a few hundred tokens in total, so one comparison on a small model is typically well under one US cent. Prices change, and longer briefs cost more. The API logs prompt and completion token counts when a model call succeeds. Do not treat this paragraph as a quote.

## Security and tenant isolation

- Passwords are hashed with bcrypt. Demo passwords are documented because the assessment requires them.
- JWTs carry the user id only. Role and organisation come from the database on each request.
- Protected routes require a valid token. Approval routes also require the Reviewer role.
- List and detail queries include `organisationId` together with the resource id.
- A resource that belongs to another organisation is returned as 404, so the response does not confirm that the id exists.
- A designer, marketer, or salesperson who tries to approve or reject receives 403.
- Marketing and Sales cannot read draft text or pending comparisons. Their approved feed is forced to their own department.
- Uploads are limited to 5 MB and to TXT or PDF. PDF text is extracted on the server. Empty and unscannable files are rejected.
- Helmet, CORS locked to `CLIENT_URL`, and a login rate limit are enabled.
- Logout clears the token in the browser. The token remains valid until it expires, because there is no server-side revocation list.

## Deployment

### MongoDB Atlas

Create a database user and a database named `project-change-desk`. Put the SRV connection string in `MONGODB_URI`. Use `retryWrites=true&w=majority`.

### Render

`render.yaml` describes the API service. Connect the Git repository, apply the Blueprint, and set `MONGODB_URI`, `OPENAI_API_KEY`, and `CLIENT_URL` in the dashboard. `JWT_SECRET` is generated by the Blueprint. The service binds to `0.0.0.0` and `$PORT`, and uses `/api/health` as the health check. After the first deploy, run the seed locally against the same database, or from a one-off shell with `SEED_CONFIRM=yes` only if you intentionally want the demo users in that database.

The free instance sleeps after a period of inactivity. The filesystem is ephemeral, which is why briefs are stored in MongoDB rather than on disk.

### Vercel

Create a project with the root directory set to `client`. Framework preset: Vite. Set `VITE_API_BASE_URL` to `https://your-render-service.onrender.com/api`. Set the API `CLIENT_URL` to the Vercel origin so the browser is allowed by CORS.

## Live demo checklist

1. Seed the database and start both processes.
2. Sign in as `alpha.designer@example.com`. Open Cedar Heights and confirm version 1 and version 2.
3. Compare those versions. Expect changes for the entrance facade, clubhouse area, and sales gallery date. Apartment mix must not appear.
4. Sign in as `alpha.marketing@example.com`. The pending comparison and draft text are not available. The approved desk is empty.
5. Sign in as `alpha.reviewer@example.com`. Approve the facade change and reject another with a comment.
6. Return as Marketing. The approved facade change and its notification are visible. The rejected change is not.
7. Sign in as `beta.reviewer@example.com`. Only Maple Court is listed. Opening the Alpha project URL returns a not-found state.
8. As the designer, confirm the approve action is not offered. The API test covers the 403.

## Known limitations

- JWT logout does not revoke the token on the server.
- Only TXT and text-based PDFs are supported. Scanned pages produce an empty-text error.
- The development line diff understands `Label: value` lines. Prose briefs need the model.
- Department notifications with no matching user are stored against the department. If several users are added later, a department-level notice can share one read flag. Personal notices are created when a matching user already exists.
- There is no email delivery, password reset, user administration screen, or live socket.
- Organisation logos are URLs, not uploaded files.
- Lists are capped at 100 items.

## Third-party software and assistance

Application code uses React, Vite, Tailwind CSS, Radix UI, TanStack Query, Axios, React Hook Form, Zod, Lucide, Express, Mongoose, jsonwebtoken, bcrypt, Multer, pdf-parse, Helmet, and the OpenAI Node SDK. This repository was implemented with AI coding assistance in Cursor. The model is used at runtime only when `OPENAI_API_KEY` is configured, and its output is validated before it is stored.
