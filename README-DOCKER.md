# Docker Setup Guide (Cross-Platform: Windows, Mac M2, Linux)

This guide provides step-by-step instructions to run the **Property Management System** on any operating system using Docker.

---

## Prerequisites

- **Docker Desktop** installed and running.
  - Windows / macOS (Intel & Apple Silicon M1/M2/M3): [Download Docker Desktop](https://www.docker.com/products/docker-desktop/)
  - Linux: Install `docker` and `docker-compose-plugin`.

---

## How to Run the Application

### 1. Clone or Copy the Repository
Make sure you have the codebase on your machine (e.g. your Mac M2 or Windows PC).

### 2. Start the System with Docker Compose
Run the following command in the root folder of the project:

```bash
docker compose up --build
```

To run in background (detached mode):

```bash
docker compose up -d --build
```

---

## What Happens Automatically

1. **MySQL Database**: Starts a MySQL 8.0 container and waits until healthy.
2. **Backend**:
   - Compiles TypeScript backend code.
   - Connects to MySQL.
   - Automatically runs Prisma database migrations (`npx prisma migrate deploy`).
   - Automatically seeds initial test users and properties (`npx prisma db seed`).
   - Serves API endpoints on `http://localhost:5001`.
3. **Frontend**:
   - Builds Next.js web application.
   - Serves frontend UI on `http://localhost:3000`.

---

## Accessing the Application

- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend API Health**: [http://localhost:5001/api](http://localhost:5001/api)

---

## Stopping the Application

To stop the running containers:

```bash
docker compose down
```

To stop containers **and remove stored database data** (fresh start):

```bash
docker compose down -v
```

---

## Viewing Logs

- View all logs:
  ```bash
  docker compose logs -f
  ```
- View backend logs:
  ```bash
  docker compose logs -f backend
  ```
- View frontend logs:
  ```bash
  docker compose logs -f frontend
  ```

---

## Apple Silicon (Mac M2) Support

All images (`node:20-alpine`, `mysql:8.0`) and Prisma binary configurations (`linux-musl-openssl-3.0.x`) are fully multi-architecture compliant (`linux/arm64` and `linux/amd64`). No special flags or Rosetta emulation are required on Mac M2!
