# Foundly

Foundly is a campus lost and found board where students can post missing or found items and respond privately with identifying details. It helps campus members reconnect belongings while keeping verification information out of public listings.

## Features

- Browse and search open lost and found posts.
- Filter posts by type and category, with paginated results.
- Create, edit, and close your own posts.
- Add private verification details that are shown only to the post owner.
- Register and sign in with an HTTP-only session cookie.
- Send one private response to an open post.
- Review responses, request an in-person check, approve a response, or decline it.
- Mark an item returned when a response is approved and decline other active responses for that post.
- Validate request bodies and query parameters and return consistent API errors.

## Technology

- MongoDB with Mongoose
- Node.js and Express 5
- React 19 and Vite
- Zod request validation
- JSON Web Tokens stored in HTTP-only cookies
- Node.js built-in test runner, Vitest, Testing Library, ESLint, and Prettier

## Architecture

The client calls the Express HTTP API. Item and claim features use separate route, controller, application use-case, and Mongoose repository layers. Mongoose models define persistence and indexes.

```mermaid
flowchart LR
  Browser[React client] --> Routes[Express routes]
  Routes --> Controllers[HTTP controllers]
  Controllers --> UseCases[Application use cases]
  UseCases --> Repositories[MongoDB repositories]
  Repositories --> Models[Mongoose models]
  Models --> Mongo[(MongoDB)]
```

```text
client/src/hooks/useBoard.js        Board data, filters, and item/claim actions
client/src/components/              React presentation components
client/src/api.js                   Shared HTTP API client
server/src/app.js                   Express setup, auth endpoints, error handling
server/src/interfaces/http/         Item and claim routes/controllers
server/src/application/             Item and claim use cases
server/src/infrastructure/          Mongoose repositories
server/src/models.js                User, Item, and Claim schemas
server/src/validation.js            Zod request schemas and query parsing
server/test/                        Node test-runner workflow tests
```

## Requirements

- Node.js 20.19+ or 22.12+ and npm
- Docker Desktop or another local MongoDB 8 instance

## Setup

From the project root:

```bash
npm install
cp .env.example .env
```

Set `JWT_SECRET` in `.env` to a random string of at least 32 characters. The example MongoDB URI is configured for the included local Docker service.

Start MongoDB:

```bash
docker compose up -d mongo
```

Start the API and React development server in separate terminals:

```bash
npm run dev:server
npm run dev:client
```

Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). The API listens on `http://localhost:4000`. Check `http://localhost:4000/health` for API and database status.

To stop MongoDB:

```bash
docker compose down
```

The named Docker volume keeps local data between restarts. To remove that data as well, run `docker compose down -v`.

## Example workflow

1. Create an account and publish a lost or found item.
2. Use the browse board to search and filter posts.
3. Sign in as another campus member and send a private response with details that help identify the item.
4. Sign back in as the post owner and review the response. Request an in-person check, decline it, or approve it to mark the item returned.

## Browser demo

The screenshots below show the board, account flow, post forms, and claim areas. The values shown are demo data; the edit-post image includes the owner's private verification field to illustrate the owner-facing form.

| Board overview                                                                                                                                                                                            | Account registration                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Foundly browse board with search and category filters](docs/screenshots/01-board-overview.png)<br>**Browse the campus board** — view the community board, search posts, and filter by type or category. | ![Account registration form](docs/screenshots/02-account-registration.png)<br>**Create an account** — register to post items and send private responses. |

| New post                                                                                                                                                                    | Edit a post                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![New lost or found post form](docs/screenshots/03-new-post-form.png)<br>**Publish a post** — describe the item and location, with an optional private verification detail. | ![Edit post form showing owner-only verification detail](docs/screenshots/04-edit-post-form.png)<br>**Update an owned post** — edit its public description and private verification detail. |

| Claim review                                                                                                                                                    | Sent responses                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Empty claim review screen](docs/screenshots/05-claim-review.png)<br>**Review responses** — owners see submitted responses here and can decide how to proceed. | ![Empty sent responses screen](docs/screenshots/06-sent-responses.png)<br>**Track responses** — claimants can follow the status of responses they sent. |

## API overview

| Method  | Endpoint                | Purpose                               |
| ------- | ----------------------- | ------------------------------------- |
| `POST`  | `/api/auth/register`    | Create an account and session         |
| `POST`  | `/api/auth/login`       | Start a session                       |
| `GET`   | `/api/auth/me`          | Restore the current session           |
| `POST`  | `/api/auth/logout`      | Clear the session cookie              |
| `GET`   | `/api/items`            | Browse and filter open posts          |
| `GET`   | `/api/items/:id`        | Get a public post                     |
| `GET`   | `/api/items/mine`       | List the signed-in user's posts       |
| `POST`  | `/api/items`            | Create a post                         |
| `PATCH` | `/api/items/:id`        | Update an owned post                  |
| `PATCH` | `/api/items/:id/close`  | Close an open post                    |
| `POST`  | `/api/items/:id/claims` | Send a private response               |
| `GET`   | `/api/claims/sent`      | List responses sent by the user       |
| `GET`   | `/api/claims/received`  | List responses to the user's posts    |
| `PATCH` | `/api/claims/:id`       | Request a meetup, approve, or decline |

`DELETE /api/items/:id` is also supported for compatibility and closes the post without deleting its history.

## Tests and quality checks

Run the workflow tests and project checks from the root:

```bash
npm test
npm run test:client
npm run lint
npm run format:check
npm run build
```

The Node tests cover request validation, controller behavior, and a MongoDB-backed API workflow using an isolated in-memory MongoDB. The client tests cover session initialization, board loading, filters, claim decisions, and board rendering/action delegation. The integration test does not connect to the developer's configured database; its first run may download a MongoDB binary for the local test process.

## AI development tool: Code0

Code0 was used for the initial application overview and the follow-up activities listed below. Codex was also used to review maintainability, architecture, validation, and workflows. The resulting implementation was independently checked with the commands above and by reviewing the route, controller, use-case, and repository boundaries.

| Code0 activity                          | What Code0 helped with                                                                                                                   | Independent verification and outcome                                                      |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Initial application overview            | First-pass application overview work                                                                                                     | Reviewed the resulting UI and ran the production client build                             |
| Refactor board state into `useBoard`    | Extracted board data, filters, and item/claim actions into `client/src/hooks/useBoard.js` with Vitest unit tests                         | Verified hook and component tests via `npm run test:client`                               |
| Modularize UI and add integration tests | Split `client/src/App.jsx` into focused components (`AppChrome`, `BoardCards`, `BoardSection`, `Modals`) and added `integration.test.js` | Verified server integration tests via `npm test` and client build via `npm run build`     |
| Optimize read queries and session check | Reduced Mongoose read hydration in item/claim repositories and handled signed-out `/api/auth/me` checks as normal state                  | Reviewed repository queries and auth flow in `server/src/app.js` and `server/src/auth.js` |

## Known limitations

- The app currently serves one shared campus board; campus-specific tenancy and moderation are not implemented.
- Posts do not support image uploads.
- There are no email verification, password recovery, or notification workflows.
- Automated tests use a disposable in-memory MongoDB instance for the integration workflow; production database behavior and deployment configuration still need environment-specific verification.
- The browser demo is local; a hosted application URL is not configured.
