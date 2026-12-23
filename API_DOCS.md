# UNITYBE API documentation

Base URL (local dev): `http://localhost:5000`

All JSON requests should include:

```http
Content-Type: application/json
```

Protected routes require:

```http
Authorization: Bearer <JWT>
```

JWT is issued by `POST /api/auth/login`. Token lifetime: **7 days**.

---

## Response envelope (as implemented)

The API uses **`ok`** (not `success`) as the boolean flag.

### Success

```json
{
  "ok": true
}
```

Additional fields are merged at the top level (there is no `data` wrapper). Examples: `token`, `user`, `users`, `service`.

### Error

```json
{
  "ok": false,
  "message": "Human-readable error description."
}
```

HTTP status codes carry the error category (400, 401, 403, 404, 409, 500).

Unhandled errors may return:

```json
{
  "ok": false,
  "message": "Internal server error."
}
```

---

## User object (public profile)

Returned on login, `/me`, and user management routes. **Password is never returned.**

| Field       | Type     | Example                          |
|------------|----------|----------------------------------|
| `id`       | string   | `"6b2aa6e2081a13e019181fe9"`     |
| `name`     | string   | `"Admin"`                        |
| `email`    | string   | `"admin@unityauto.com"`          |
| `phone`    | string   | `""`                             |
| `role`     | string   | `"admin"` \| `"manager"` \| `"salesperson"` — JWT / middleware access level |
| `roleId`   | string \| null | Catalog role id from `/api/roles` |
| `assignedRole` | object \| null | `{ id, name, permissions[] }` when populated |
| `status`   | string   | `"active"` \| `"inactive"`       |
| `createdAt`| string   | `"2026-12-22T16:35:46.058Z"`     |
| `updatedAt`| string   | `"2026-12-22T16:35:46.058Z"`     |

---

## Roles

| Role           | Description                                      |
|----------------|--------------------------------------------------|
| `admin`        | Full access; user CRUD; register users            |
| `manager`      | Team visibility for users; full CRM (future)     |
| `salesperson`  | Own profile only on user endpoints (see below)   |

---

## Health

### `GET /api/health`

**Auth:** None  

**Response 200**

```json
{
  "ok": true,
  "service": "unitybe"
}
```

---

## Auth

### `POST /api/auth/login`

**Auth:** None  
**Who can call:** Anyone  

**Request body**

```json
{
  "email": "admin@unityauto.com",
  "password": "admin12345"
}
```

| Field      | Required | Notes                    |
|-----------|----------|--------------------------|
| `email`   | Yes      | Trimmed, lowercased      |
| `password`| Yes      | Plain text (min 8 at signup) |

**Success 200**

```json
{
  "ok": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "6b2aa6e2081a13e019181fe9",
    "name": "Admin",
    "email": "admin@unityauto.com",
    "phone": "",
    "role": "admin",
    "status": "active",
    "createdAt": "2026-12-22T16:35:46.058Z",
    "updatedAt": "2026-12-22T16:35:46.058Z"
  }
}
```

JWT payload (decoded) includes: `sub`, `id`, `email`, `role`, `iat`, `exp`.

**Errors**

| Status | `message` example                    | When                          |
|--------|--------------------------------------|-------------------------------|
| 400    | `"Email and password are required."` | Missing fields                |
| 401    | `"Invalid email or password."`       | Wrong credentials             |
| 403    | `"This account is deactivated."`     | `status` is `inactive`        |

---

### `POST /api/auth/register`

**Auth:** `Authorization: Bearer <token>` — **admin only**  
**Who can call:** `admin`

**Request body**

```json
{
  "name": "Priya Verma",
  "email": "priya@unityauto.com",
  "password": "securepass1",
  "role": "salesperson",
  "phone": "9876543210"
}
```

| Field      | Required | Notes                                      |
|-----------|----------|--------------------------------------------|
| `name`    | Yes      |                                            |
| `email`   | Yes      | Unique                                     |
| `password`| Yes      | Min 8 characters                           |
| `role`    | Yes      | `admin` \| `manager` \| `salesperson`      |
| `phone`   | No       | Defaults to `""`                           |

**Success 201**

```json
{
  "ok": true,
  "user": {
    "id": "677a1b2c3d4e5f6789012345",
    "name": "Priya Verma",
    "email": "priya@unityauto.com",
    "phone": "9876543210",
    "role": "salesperson",
    "status": "active",
    "createdAt": "2026-12-22T17:00:00.000Z",
    "updatedAt": "2026-12-22T17:00:00.000Z"
  }
}
```

**Errors**

| Status | `message` example                                              |
|--------|----------------------------------------------------------------|
| 401    | `"Authentication required."` / `"Invalid or expired token."` |
| 403    | `"You do not have permission for this action."`                |
| 400    | Validation messages (missing fields, role, password length)    |
| 409    | `"A user with this email already exists."`                     |

---

### `GET /api/auth/me`

**Auth:** `Authorization: Bearer <token>` required  
**Who can call:** Any authenticated **active** user  

**Request body:** None  

**Success 200**

```json
{
  "ok": true,
  "user": {
    "id": "6b2aa6e2081a13e019181fe9",
    "name": "Admin",
    "email": "admin@unityauto.com",
    "phone": "",
    "role": "admin",
    "status": "active",
    "createdAt": "2026-12-22T16:35:46.058Z",
    "updatedAt": "2026-12-22T16:35:46.058Z"
  }
}
```

**Errors**

| Status | `message` example                         |
|--------|-------------------------------------------|
| 401    | `"Authentication required."`              |
| 401    | `"Invalid or expired token."`             |
| 401    | `"User not found or inactive."`             |

---

## Users (`/api/users`)

All routes below require **`Authorization: Bearer <token>`**.

### `GET /api/users`

**Who can call:**

| Role          | Access                                                                 |
|---------------|------------------------------------------------------------------------|
| `admin`       | Lists **all** users                                                    |
| `manager`     | Lists users with role `manager` or `salesperson` only (not admins)      |
| `salesperson` | **Denied** — 403                                                     |

**Request body:** None  

**Success 200**

```json
{
  "ok": true,
  "users": [
    {
      "id": "6b2aa6e2081a13e019181fe9",
      "name": "Admin",
      "email": "admin@unityauto.com",
      "phone": "",
      "role": "admin",
      "status": "active",
      "createdAt": "2026-12-22T16:35:46.058Z",
      "updatedAt": "2026-12-22T16:35:46.058Z"
    }
  ]
}
```

**Errors**

| Status | `message` example                                      |
|--------|--------------------------------------------------------|
| 401    | Auth failures (same as `/me`)                          |
| 403    | `"You do not have permission to list users."`          |

---

### `GET /api/users/:id`

**URL param:** `id` — MongoDB user id  

**Who can call:**

| Role          | Access                                                                 |
|---------------|------------------------------------------------------------------------|
| `admin`       | Any user                                                               |
| `manager`     | Users with role `manager` or `salesperson`, or **own** profile         |
| `salesperson` | **Own profile only** (`:id` must match logged-in user)                 |

**Success 200**

```json
{
  "ok": true,
  "user": {
    "id": "677a1b2c3d4e5f6789012345",
    "name": "Priya Verma",
    "email": "priya@unityauto.com",
    "phone": "9876543210",
    "role": "salesperson",
    "status": "active",
    "createdAt": "2026-12-22T17:00:00.000Z",
    "updatedAt": "2026-12-22T17:00:00.000Z"
  }
}
```

**Errors**

| Status | `message` example                                        |
|--------|----------------------------------------------------------|
| 401    | Auth failures                                            |
| 403    | `"You do not have permission to view this user."`        |
| 404    | `"User not found."`                                      |

---

### `POST /api/users`

**Who can call:** **`admin` only**

**Request body**

```json
{
  "name": "Rahul Singh",
  "email": "rahul@unityauto.com",
  "password": "securepass1",
  "roleId": "677c01ab34cd56ef7890abcd",
  "phone": "9123456780",
  "status": "active"
}
```

| Field      | Required | Notes                                      |
|-----------|----------|--------------------------------------------|
| `name`    | Yes      |                                            |
| `email`   | Yes      | Unique                                     |
| `password`| Yes      | Min 8 characters                           |
| `roleId`  | Yes*     | Id from `GET /api/roles` — sets `assignedRole` and derives `role` from catalog **name** |
| `role`    | Yes*     | Alternative to `roleId`: `admin` \| `manager` \| `salesperson` |
| `phone`   | No       |                                            |
| `status`  | No       | `active` (default) or `inactive`           |

\* Provide **`roleId`** (recommended) **or** **`role`**, not both required but one is required.

Catalog names `admin`, `manager`, `salesperson` (or `sales` / `staff`) map to the same JWT `role`. Other names default access to `salesperson`.

**Success 201**

```json
{
  "ok": true,
  "user": {
    "id": "677a1b2c3d4e5f6789012346",
    "name": "Rahul Singh",
    "email": "rahul@unityauto.com",
    "phone": "9123456780",
    "role": "manager",
    "status": "active",
    "createdAt": "2026-12-22T17:05:00.000Z",
    "updatedAt": "2026-12-22T17:05:00.000Z"
  }
}
```

**Errors:** Same patterns as `POST /api/auth/register` (401/403/400/409).

---

### `PUT /api/users/:id`

**Who can call:** **`admin` only**

**URL param:** `id` — user to update  

**Request body** (all fields optional; send only what you change)

```json
{
  "name": "Rahul S.",
  "email": "rahul.singh@unityauto.com",
  "password": "newsecurepass",
  "role": "salesperson",
  "phone": "9123456780",
  "status": "inactive"
}
```

| Field      | Notes                                                |
|-----------|------------------------------------------------------|
| `password`| If sent non-empty, min 8 chars; re-hashed on save    |
| `role`    | Must be valid enum if provided                       |
| `status`  | `active` or `inactive` if provided                     |

**Success 200**

```json
{
  "ok": true,
  "user": {
    "id": "677a1b2c3d4e5f6789012346",
    "name": "Rahul S.",
    "email": "rahul.singh@unityauto.com",
    "phone": "9123456780",
    "role": "salesperson",
    "status": "inactive",
    "createdAt": "2026-12-22T17:05:00.000Z",
    "updatedAt": "2026-12-22T17:10:00.000Z"
  }
}
```

**Errors**

| Status | `message` example                              |
|--------|------------------------------------------------|
| 401/403| Auth / not admin                               |
| 404    | `"User not found."`                            |
| 400    | Validation (role, password length)             |
| 409    | `"A user with this email already exists."`     |

---

### `DELETE /api/users/:id`

**Who can call:** **`admin` only**

**URL param:** `id` — user to delete  

**Request body:** None  

**Success 200**

```json
{
  "ok": true
}
```

**Errors**

| Status | `message` example                    | When                |
|--------|--------------------------------------|---------------------|
| 401/403| Auth / not admin                     |                     |
| 404    | `"User not found."`                  |                     |
| 400    | `"You cannot delete your own account."` | Admin deletes self |

---

## Module-based access

Each **Role** stores **`permissions`** as an array of **CRM module keys**. If a module is granted, the user may perform **all actions** in that module (no separate create/read/update/delete flags).

| Module key       | Label           |
|------------------|-----------------|
| `leads`          | Leads           |
| `follow_ups`     | Follow-ups      |
| `appointments`   | Appointments    |
| `stock_vehicle`  | Stock Vehicle   |
| `book_vehicle`   | Book Vehicle    |
| `reports`        | Reports         |
| `analysis`       | Analysis        |
| `users`          | Users           |
| `team`           | Team            |

Middleware **`requireModule(key)`** / **`requireAnyModule(...keys)`** checks the logged-in user’s `assignedRole.permissions`. If the user has no assigned role, defaults follow JWT `role` (`admin` → all modules; `manager` → all except `users`; `salesperson` → leads, follow-ups, appointments, stock, book).

**Route examples:** `/api/users` + `/api/roles` → `users` module; `/api/cars` → `stock_vehicle`; `GET /api/users` also allows `team` module.

Seed defaults: `npm run seed:roles`

---

## Roles (module catalog — `/api/roles`)

Configurable roles with **module** keys in `permissions`. The User’s JWT `role` (`admin` | `manager` | `salesperson`) is still set from the catalog role **name** when using `roleId`.

### Role object

| Field          | Type     | Example |
|----------------|----------|---------|
| `id`           | string   | `"677c01ab34cd56ef7890abcd"` |
| `name`         | string   | `"manager"` |
| `permissions`  | string[] | `["leads", "stock_vehicle", "team"]` |
| `createdAt`    | string   | ISO date-time |
| `updatedAt`    | string   | ISO date-time |

All `/api/roles` routes require **`Authorization: Bearer <token>`** and **`users`** module access.

### `GET /api/roles`

**Success 200**

```json
{
  "ok": true,
  "roles": [
    {
      "id": "677c01ab34cd56ef7890abcd",
      "name": "manager",
      "permissions": ["leads", "stock_vehicle", "team"],
      "createdAt": "2026-12-22T19:00:00.000Z",
      "updatedAt": "2026-12-22T19:00:00.000Z"
    }
  ]
}
```

### `GET /api/roles/:id`

**Success 200**

```json
{
  "ok": true,
  "role": {
    "id": "677c01ab34cd56ef7890abcd",
    "name": "inventory_manager",
    "permissions": ["cars.read", "cars.write"],
    "createdAt": "2026-12-22T19:00:00.000Z",
    "updatedAt": "2026-12-22T19:00:00.000Z"
  }
}
```

**Errors:** `404` `"Role not found."`

### `POST /api/roles`

**Request body (JSON)**

```json
{
  "name": "salesperson",
  "permissions": ["leads", "follow_ups", "appointments", "stock_vehicle", "book_vehicle"]
}
```

**Success 201**

```json
{
  "ok": true,
  "role": {
    "id": "677c01ab34cd56ef7890abcd",
    "name": "salesperson",
    "permissions": ["leads", "follow_ups", "appointments", "stock_vehicle", "book_vehicle"],
    "createdAt": "2026-12-22T19:00:00.000Z",
    "updatedAt": "2026-12-22T19:00:00.000Z"
  }
}
```

**Errors:** `400` validation, `409` duplicate name

### `PUT /api/roles/:id`

**Request body (JSON)** — partial update

```json
{
  "name": "manager",
  "permissions": ["leads", "follow_ups", "stock_vehicle", "reports", "team"]
}
```

**Success 200**

```json
{
  "ok": true,
  "role": { }
}
```

### `DELETE /api/roles/:id`

**Success 200**

```json
{
  "ok": true,
  "message": "Role deleted."
}
```

---

## Car object (inventory)

| Field            | Type       | Example / values                                      |
|-----------------|------------|-------------------------------------------------------|
| `id`            | string     | `"677b12ab34cd56ef78901234"`                          |
| `make`          | string     | `"Hyundai"`                                           |
| `model`         | string     | `"i20"`                                               |
| `year`          | number     | `2021`                                                |
| `price`         | number     | `650000` (INR)                                        |
| `mileage`       | number     | `32000` (km)                                          |
| `fuelType`      | string     | `petrol` \| `diesel` \| `cng` \| `electric` \| `hybrid` |
| `transmission`  | string     | `manual` \| `automatic`                               |
| `color`         | string     | `"White"`                                             |
| `description`   | string     | `"Single owner, full service history."`               |
| `images`        | string[]   | `["/uploads/cars/1734890123-123-photo.jpg"]`          |
| `showOnWebsite` | boolean    | `false`                                               |
| `status`        | string     | `available` \| `sold` \| `reserved`                   |
| `createdBy`     | object     | `{ "id": "...", "name": "Admin", "email": "..." }`    |
| `createdAt`     | string     | ISO date-time                                         |
| `updatedAt`     | string     | ISO date-time                                         |

Image URLs are **relative paths** served from `GET http://localhost:5000/uploads/...`.

---

## Git-backed car images (optional)

When **`GIT_TOKEN`** and **`GIT_REPO_URL`** are set, uploaded car images are pushed to GitHub (clone + commit + push under `/tmp` when `git` is available on the server; otherwise the **GitHub Contents API**). The API stores **`raw.githubusercontent.com`** URLs on each car’s **`images`** array. Uploaded temp files under `/tmp/uploads/cars` are deleted after push.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GIT_TOKEN` | Yes (for Git flow) | — | GitHub personal access token with **`repo`** scope. Create at [github.com/settings/tokens](https://github.com/settings/tokens). Do not commit this value. |
| `GIT_REPO_URL` | Yes (for Git flow) | — | HTTPS or SSH URL, e.g. `https://github.com/your-org/your-repo.git` |
| `GIT_BRANCH` | No | `main` | Branch to commit images to |
| `GIT_IMAGES_PATH` | No | `uploads/cars` | Folder path inside the repo |

Add **`GIT_TOKEN`** and **`GIT_REPO_URL`** to Vercel (Production + Preview as needed) alongside `MONGODB_URI` and `JWT_SECRET`.

On **`DELETE /api/cars/:id`**, the API attempts to remove each GitHub-hosted image from the repo (best effort).

---

## Cars (CRM — `/api/cars`)

All routes require **`Authorization: Bearer <token>`** unless noted.

### List query params (shared by `GET /api/cars` and `GET /api/public/cars` where applicable)

| Param            | Type    | Example     | Notes |
|------------------|---------|-------------|-------|
| `page`           | number  | `1`         | Default `1` |
| `limit`          | number  | `20`        | Default `20`, max `100` |
| `status`         | string  | `available` | `available` \| `sold` \| `reserved` — **ignored for salesperson** (always `available`) |
| `make`           | string  | `Hyundai`   | Exact match, case-insensitive |
| `minPrice`       | number  | `300000`    |                               |
| `maxPrice`       | number  | `800000`    |                               |
| `showOnWebsite`  | boolean | `true`      | Filter by website flag        |

**Pagination object (success responses):**

```json
{
  "page": 1,
  "limit": 20,
  "total": 42,
  "pages": 3
}
```

---

### `GET /api/cars`

**Who can call:**

| Role          | Access |
|---------------|--------|
| `admin`       | All cars; all filters |
| `manager`     | All cars; all filters |
| `salesperson` | **Only `status=available`** (query `status` ignored) |

**Request body:** None  

**Success 200**

```json
{
  "ok": true,
  "cars": [
    {
      "id": "677b12ab34cd56ef78901234",
      "make": "Hyundai",
      "model": "i20",
      "year": 2021,
      "price": 650000,
      "mileage": 32000,
      "fuelType": "petrol",
      "transmission": "manual",
      "color": "White",
      "description": "Single owner.",
      "images": ["/uploads/cars/1734890123-1.jpg"],
      "showOnWebsite": true,
      "status": "available",
      "createdBy": {
        "id": "6b2aa6e2081a13e019181fe9",
        "name": "Admin",
        "email": "admin@unityauto.com"
      },
      "createdAt": "2026-12-22T18:00:00.000Z",
      "updatedAt": "2026-12-22T18:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "pages": 1
  }
}
```

**Errors:** `401` auth failures.

---

### `GET /api/cars/:id`

**Who can call:**

| Role          | Access |
|---------------|--------|
| `admin`       | Any car |
| `manager`     | Any car |
| `salesperson` | Only if `status` is `available` |

**Success 200**

```json
{
  "ok": true,
  "car": {
    "id": "677b12ab34cd56ef78901234",
    "make": "Hyundai",
    "model": "i20",
    "year": 2021,
    "price": 650000,
    "mileage": 32000,
    "fuelType": "petrol",
    "transmission": "manual",
    "color": "White",
    "description": "Single owner.",
    "images": [],
    "showOnWebsite": false,
    "status": "available",
    "createdBy": { "id": "6b2aa6e2081a13e019181fe9", "name": "Admin", "email": "admin@unityauto.com" },
    "createdAt": "2026-12-22T18:00:00.000Z",
    "updatedAt": "2026-12-22T18:00:00.000Z"
  }
}
```

**Errors**

| Status | `message` example |
|--------|-------------------|
| 403    | `"You do not have permission to view this car."` |
| 404    | `"Car not found."` |

---

### `POST /api/cars/upload-images`

**Who can call:** users with **`stock_vehicle`** module (same as other car routes)

**Content-Type:** `multipart/form-data`  

**Files:** field name **`images`** (up to 12, max 5 MB each)

**Success 200**

```json
{
  "ok": true,
  "urls": [
    "https://raw.githubusercontent.com/your-org/your-repo/main/uploads/cars/1734890123-1.jpg"
  ]
}
```

---

### `POST /api/cars`

**Who can call:** `admin`, `manager`  

**Content-Type:** `multipart/form-data`  

**Form fields**

| Field           | Required | Example |
|----------------|----------|---------|
| `make` / `brand` | Yes    | `Hyundai` |
| `model`        | Yes      | `i20` |
| `year`         | Yes      | `2021` |
| `price` / `sellingPrice` | Yes | `650000` |
| `mileage` / `kilometres` | Yes | `32000` |
| `fuelType`     | Yes      | `petrol` |
| `transmission` | Yes      | `manual` |
| `color`        | Yes      | `White` |
| `description`  | No       | `Full service history` |
| `status`       | No       | `available` (default) |
| `showOnWebsite`| No       | `false` (default) — send `true` / `false` |

**Files:** field name **`images`** (up to **12** images, max **5 MB** each, `image/*` only)

**Success 201**

```json
{
  "ok": true,
  "car": {
    "id": "677b12ab34cd56ef78901234",
    "make": "Hyundai",
    "model": "i20",
    "year": 2021,
    "price": 650000,
    "mileage": 32000,
    "fuelType": "petrol",
    "transmission": "manual",
    "color": "White",
    "description": "Full service history",
    "images": ["/uploads/cars/1734890123-1.jpg"],
    "showOnWebsite": false,
    "status": "available",
    "createdBy": { "id": "6b2aa6e2081a13e019181fe9", "name": "Admin", "email": "admin@unityauto.com" },
    "createdAt": "2026-12-22T18:00:00.000Z",
    "updatedAt": "2026-12-22T18:00:00.000Z"
  }
}
```

**Errors:** `401`, `403`, `400` (validation / invalid image), `413` (file too large via Multer)

---

### `PUT /api/cars/:id`

**Who can call:** `admin`, `manager`  

**Content-Type:** `multipart/form-data` (same fields as create; all optional — partial update)

**Files:** optional `images` — **appended** to existing `images` array  

**Optional:** `images` as JSON string array in form body to **replace** the full list, e.g. `["/uploads/cars/a.jpg"]`

**Success 200**

```json
{
  "ok": true,
  "car": { }
}
```

(`car` object same shape as above.)

**Errors:** `401`, `403`, `404`, `400`

---

### `DELETE /api/cars/:id`

**Who can call:** **`admin` only**

**Success 200**

```json
{
  "ok": true,
  "message": "Car deleted."
}
```

**Errors:** `401`, `403`, `404`

---

### `PATCH /api/cars/:id/toggle-website`

**Who can call:** `admin`, `manager`  

**Request body:** None  

Toggles `showOnWebsite` between `true` and `false`.

**Success 200**

```json
{
  "ok": true,
  "car": {
    "id": "677b12ab34cd56ef78901234",
    "showOnWebsite": true
  },
  "message": "Car is now visible on the website."
}
```

**Errors:** `401`, `403`, `404`

---

## Public website cars

### `GET /api/public/cars`

**Auth:** None  

Returns only cars with **`showOnWebsite: true`**.

Supports query params: `page`, `limit`, `make`, `minPrice`, `maxPrice` (not `status` / internal flags).

**Success 200**

```json
{
  "ok": true,
  "cars": [
    {
      "id": "677b12ab34cd56ef78901234",
      "make": "Hyundai",
      "model": "i20",
      "year": 2021,
      "price": 650000,
      "mileage": 32000,
      "fuelType": "petrol",
      "transmission": "manual",
      "color": "White",
      "description": "Single owner.",
      "images": ["/uploads/cars/1734890123-1.jpg"],
      "showOnWebsite": true,
      "status": "available",
      "createdAt": "2026-12-22T18:00:00.000Z",
      "updatedAt": "2026-12-22T18:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "pages": 1
  }
}
```

(`createdBy` may be omitted or id-only on public list.)

---

## Leads

All `/api/leads` routes require **Bearer** auth and the **`leads`** module on the user’s assigned role (admin catalog role includes all modules).

**Visibility**

| Role | List / export scope |
|------|---------------------|
| `admin` | All leads |
| `manager` | Team leads: unassigned + assigned to active `manager` / `salesperson` |
| `salesperson` | Leads where `assignedStaffId` is self only |

**Lead object (API)** — matches UNITYFE `Lead` (+ `leadNumber` as display id). Passwords never appear.

| Field | Type | Notes |
|-------|------|--------|
| `id` | string | MongoDB id |
| `leadNumber` | string | e.g. `LEAD-0001` |
| `customerName` | string | |
| `mobile` | string | 10-digit Indian mobile |
| `alternateContact`, `whatsapp`, `email`, `city` | string? | |
| `source` | string | See `GET /api/leads/meta` |
| `preferredCar` | string? | |
| `budget`, `budgetMin`, `budgetMax` | number? | |
| `preferredYear`, `fuelType`, `transmission`, `purchaseTimeline` | string? | |
| `priority` | `Hot` \| `Warm` \| `Cold` | |
| `assignedStaffId` | string \| null | Maps to `assignedTo` in DB |
| `status` | string | Pipeline status |
| `lostReason`, `lostNotes`, `onHoldReason`, `remarks` | string? | |
| `interestedVehicleId` | string \| null | Car id |
| `bookingId` | string \| null | Required before `Won` (except booking workflow) |
| `createdById` | string | |
| `lastContactAt`, `nextFollowUpAt` | ISO string? | |
| `createdAt`, `updatedAt` | ISO string | |
| `followUps`, `activities` | arrays? | When `?include=followUps,activities` |

Follow-ups and activities are **embedded** on the lead document.

### `GET /api/leads/meta`

**Auth:** Bearer + `leads` module  

**Response 200**

```json
{
  "ok": true,
  "sources": ["Website", "OLX", "..."],
  "statuses": ["New", "Contacted", "..."],
  "priorities": ["Hot", "Warm", "Cold"],
  "lostReasons": ["Other", "..."],
  "fuelTypes": ["Petrol", "..."],
  "transmissions": ["Manual", "Automatic"],
  "purchaseTimelines": ["Immediately", "..."]
}
```

### `GET /api/leads`

Query: `q`, `tab` (`all`|`new`|`my`|`hot`|`due_today`|`overdue`|`won`|`lost`), `source` / `sources`, `status` / `statuses`, `priority` / `priorities`, `assignedStaffId` / `staffIds`, `page`, `limit` (default **30**), `sort` (default `-updatedAt`), `slim=1` for list rows.

**Response 200**

```json
{
  "ok": true,
  "leads": [
    {
      "id": "675a1c2e8f0b2a0012345678",
      "leadNumber": "LEAD-0001",
      "customerName": "Rahul Sharma",
      "mobile": "9876543210",
      "source": "Website",
      "status": "New",
      "priority": "Warm",
      "assignedStaffId": null,
      "createdAt": "2026-12-22T18:00:00.000Z",
      "updatedAt": "2026-12-22T18:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 30, "total": 1, "pages": 1 }
}
```

### `POST /api/leads`

**Body (required:** `customerName`, `mobile`, `source` **)**

```json
{
  "customerName": "Rahul Sharma",
  "mobile": "9876543210",
  "source": "Website",
  "priority": "Warm",
  "status": "New",
  "assignedStaffId": null,
  "budget": 950000,
  "preferredCar": "Hyundai Creta"
}
```

**Response 201** — `{ "ok": true, "lead": { ... } }`  
**409** — duplicate mobile.

### `GET /api/leads/:id`

`?include=followUps,activities`

### `PATCH /api/leads/:id`

Partial update. **Lost** requires `lostReason`; **On Hold** requires `onHoldReason`; **Won** requires `bookingId` on the lead.

### `PATCH /api/leads/:id/status` or `.../stage`

Kanban drag: `{ "status": "Qualified" }` (alias `stage`).

### `DELETE /api/leads/:id`

**Admin only.**

### `POST /api/leads/bulk-assign`

```json
{ "leadIds": ["..."], "assignedStaffId": "..." }
```

Admin / manager.

### `POST /api/leads/bulk-status`

```json
{
  "leadIds": ["..."],
  "status": "On Hold",
  "onHoldReason": "Awaiting customer"
}
```

Returns `{ "ok": true, "updated": 2, "errors": [{ "leadId": "...", "message": "..." }] }`.

### `DELETE /api/leads/bulk`

```json
{ "leadIds": ["..."] }
```

Admin only.

### `POST /api/leads/:id/contact-log`

Mirrors UNITYFE **Record contact**.

```json
{
  "contactType": "Call",
  "clientResponse": "Will visit Saturday.",
  "outcome": "schedule",
  "nextFollowUpAt": "2026-12-24T10:00:00.000Z",
  "newStatus": "Qualified",
  "priority": "Hot"
}
```

`outcome`: `schedule` | `purchased` | `do_not_call` (sets Won/Lost).

### `POST /api/leads/:id/follow-ups`

```json
{
  "scheduledAt": "2026-12-24T10:00:00.000Z",
  "type": "Call",
  "assignedStaffId": "...",
  "notes": "Callback"
}
```

### `PATCH /api/leads/:id/follow-ups/:followUpId`

```json
{ "status": "Completed", "outcome": "Customer confirmed visit." }
```

### `GET /api/leads/:id/activities`

Paginated activity list (embedded), newest first.

### `GET /api/leads/export`

Same query filters as list. **Response:** `text/csv` attachment (columns: Lead ID, Customer, Mobile, Source, Status, Priority, Staff, Budget, Preferred Car, Last Contact, Next Follow-up, Created).

### `POST /api/leads/import`

`multipart/form-data` field **`file`** (CSV), or JSON `{ "csv": "..." }`.

Expected headers (case-insensitive): customer name + mobile required; optional source, city, budget, preferredCar.

**Response 201**

```json
{
  "ok": true,
  "imported": 5,
  "skipped": 1,
  "leads": [{ "row": 2, "leadNumber": "LEAD-0010", "id": "..." }],
  "errors": [{ "row": 4, "message": "Invalid mobile (need 10-digit Indian number)." }]
}
```

---

## Quick reference

| Method | Path                 | Auth   | Roles allowed                          |
|--------|----------------------|--------|----------------------------------------|
| GET    | `/api/health`        | No     | Public                                 |
| POST   | `/api/auth/login`    | No     | Public                                 |
| POST   | `/api/auth/register` | Bearer | `admin`                                |
| GET    | `/api/auth/me`       | Bearer | Any active user                        |
| GET    | `/api/users`         | Bearer | `admin` (all), `manager` (team), `salesperson` → 403 |
| GET    | `/api/users/:id`     | Bearer | `admin` (any), `manager` (team + self), `salesperson` (self) |
| POST   | `/api/users`         | Bearer | `admin`                                |
| PUT    | `/api/users/:id`     | Bearer | `admin`                                |
| DELETE | `/api/users/:id`     | Bearer | `admin`                                |
| GET    | `/api/cars`          | Bearer | `admin`, `manager` (all), `salesperson` (available only) |
| GET    | `/api/cars/:id`      | Bearer | `admin`, `manager` (any), `salesperson` (available only) |
| POST   | `/api/cars`          | Bearer | `admin`, `manager`                     |
| PUT    | `/api/cars/:id`      | Bearer | `admin`, `manager`                     |
| DELETE | `/api/cars/:id`     | Bearer | `admin`                                |
| PATCH  | `/api/cars/:id/toggle-website` | Bearer | `admin`, `manager`           |
| GET    | `/api/public/cars`   | No     | Public (`showOnWebsite: true` only)    |
| GET    | `/api/roles`         | Bearer | `users` module                         |
| GET    | `/api/roles/:id`     | Bearer | `users` module                         |
| POST   | `/api/roles`         | Bearer | `users` module                         |
| PUT    | `/api/roles/:id`     | Bearer | `users` module                         |
| DELETE | `/api/roles/:id`     | Bearer | `users` module                         |
| GET    | `/api/leads`         | Bearer | `leads` module (scoped by role)        |
| GET    | `/api/leads/meta`    | Bearer | `leads` module                         |
| GET    | `/api/leads/export`  | Bearer | `leads` module                         |
| POST   | `/api/leads/import`  | Bearer | `leads` module                         |
| POST   | `/api/leads`         | Bearer | `leads` module                         |
| POST   | `/api/leads/bulk-assign` | Bearer | `leads`; admin/manager            |
| POST   | `/api/leads/bulk-status` | Bearer | `leads`; admin/manager            |
| DELETE | `/api/leads/bulk`    | Bearer | `leads`; admin only                    |
| GET    | `/api/leads/:id`     | Bearer | `leads` module (scoped)               |
| PATCH  | `/api/leads/:id`     | Bearer | `leads` module (scoped)               |
| PATCH  | `/api/leads/:id/status` | Bearer | `leads` module (kanban)             |
| DELETE | `/api/leads/:id`     | Bearer | `leads`; admin only                    |
| POST   | `/api/leads/:id/contact-log` | Bearer | `leads` module                  |

---

## Environment variables

| Variable       | Purpose                          |
|----------------|----------------------------------|
| `MONGODB_URI`  | MongoDB Atlas connection string  |
| `JWT_SECRET`   | JWT signing secret               |
| `PORT`         | Server port (default `5000`)     |

---

## Mapping to `{ success, data, message }` (frontend helpers)

If you prefer a `success` / `data` wrapper in client code, map responses like this:

- **Success:** `success = ok`, `data = { token, user, users, … }` (all keys except `ok`), `message` optional.
- **Error:** `success = false`, `error = message`, `message` same as `message` field.

The HTTP API itself remains `{ ok, … }` as shown above.