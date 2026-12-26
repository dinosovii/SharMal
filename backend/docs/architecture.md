# Shar Mal architecture

```mermaid
flowchart LR
  Visitor[Visitor] --> Web["React frontend<br/>Vercel: shar-mal"]
  Member["Signed-in member, agent or admin"] --> Web
  Web -->|"/api rewrite"| API["Express API<br/>Vercel: shar-mal-api, Singapore"]
  API --> Auth["Login and sessions<br/>email/password and Google"]
  API --> Listings["Listings<br/>search, filters and detail"]
  API --> Agents["Agents<br/>approved profiles are public"]
  API --> Roommates["Roommates<br/>sign-in required"]
  API --> Admin["Admin<br/>ADMIN role: security and logs"]
  Auth --> Prisma[Prisma]
  Listings --> Prisma
  Agents --> Prisma
  Roommates --> Prisma
  Admin --> Prisma
  Prisma -->|pooled connection| DB[("Neon PostgreSQL<br/>ap-southeast-1")]
  Migrations["Prisma migrations"] -->|direct connection| DB
  Web -->|map tiles| Maps["OpenFreeMap"]
  GitHub["GitHub Actions<br/>build, test and deploy"] --> Web
  GitHub --> API
  API -.-> Cloudinary["Cloudinary<br/>not integrated yet"]
  Monitor["UptimeRobot<br/>not set up yet"] -.->|"GET /api/health"| API
  DB -.-> Backup["Database backups<br/>pending verification"]
```

- **Authentication:** email/password and Google Sign-In. Google requires a configured client ID.
- **Database:** Neon PostgreSQL. Runtime uses the intended pooled endpoint (`DATABASE_URL`); migrations prefer `DIRECT_URL` or `DATABASE_URL_UNPOOLED`. Production settings require verification.
- **Photos:** uploaded rental JPEGs are stored in PostgreSQL `BYTEA` and served by `/api/photos/:id`. Listing responses exclude binary data; demo images are frontend files. Cloudinary is not integrated.
- **CI/CD:** GitHub Actions builds and tests both applications. Production deployment requires verification.
- **Health:** `/api/health` checks the API process, not database connectivity. UptimeRobot is pending.
- **Backups:** backup and restoration procedures are pending verification.
- **Support:** `/api/support` saves validated requests and returns a ticket receipt; admins review tickets in their overview. Contact details on the page are labelled demo placeholders.
