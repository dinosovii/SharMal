# Shar Mal architecture

```mermaid
flowchart LR
  Visitor[Visitor] --> Web["React frontend<br/>Vercel: shar-mal"]
  Member["Signed-in member, agent or admin"] --> Web
  Web -->|"/api rewrite"| API["Express API<br/>Vercel: shar-mal-api, Singapore"]
  API --> Auth["Login and sessions<br/>(email and password)"]
  API --> Listings["Listings"]
  API --> Agents["Agents<br/>approved profiles are public"]
  API --> Roommates["Roommates<br/>sign-in required"]
  API --> Admin["Admin<br/>ADMIN role: security and logs"]
  Auth --> Prisma[Prisma]
  Listings --> Prisma
  Agents --> Prisma
  Roommates --> Prisma
  Admin --> Prisma
  Prisma -->|pooled connection| DB[("Neon PostgreSQL<br/>ap-southeast-1")]
  Migrations["Migrations at deploy"] -->|direct connection| DB
  Web -->|map tiles| Maps["OpenFreeMap"]
  Cloudinary["Cloudinary<br/>NOT connected"]
  Monitor["UptimeRobot<br/>not set up yet"] -.->|"GET /api/health"| API
```

- **Database:** Neon PostgreSQL. The app connects through Neon's pooler; migrations use the direct address (`DATABASE_URL_UNPOOLED`).
- **Photos:** listing photos are image files served by the frontend, or URLs stored on the listing. Cloudinary is not integrated: there is no code or production setting for it.
- **Health:** `/api/health` shows that the API process is running. It does not query the database.
