import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import app from "../src/app";
import prisma from "../src/config/prisma";

test("agent phone and photo changes require reapproval", async () => {
  const databaseUrl = new URL(process.env.DATABASE_URL ?? "");

  assert.ok(
    ["localhost", "127.0.0.1"].includes(databaseUrl.hostname),
    "Integration tests must use a local database."
  );

  const suffix = randomBytes(8).toString("hex");
  const agentEmail = `agent-${suffix}@sharmal.invalid`;
  const adminEmail = `admin-${suffix}@sharmal.invalid`;

  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));

  const address = server.address() as { port: number };
  const base = `http://127.0.0.1:${address.port}`;

  try {
    const agent = await prisma.user.create({
      data: {
        name: "Test Agent",
        email: agentEmail,
        passwordHash: "disabled",
        role: "USER",
      },
    });

    const admin = await prisma.user.create({
      data: {
        name: "Test Admin",
        email: adminEmail,
        passwordHash: "disabled",
        role: "ADMIN",
      },
    });

    async function headersFor(userId: number) {
      const token = randomBytes(32).toString("hex");

      await prisma.session.create({
        data: {
          userId,
          tokenHash: createHash("sha256").update(token).digest("hex"),
          expiresAt: new Date(Date.now() + 600000),
        },
      });

      return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };
    }

    const headers = await headersFor(agent.id);
    const adminHeaders = await headersFor(admin.id);

    let profile = {
      agentPhone: "09000000001",
      agentArea: "Hlaing",
      agentAbout: "Helping renters find suitable rooms.",
    };

    const photo = "data:image/jpeg;base64,/9j/AAAA";
    const replacement = "data:image/jpeg;base64,/9j/BBBB";

    async function save(data: object) {
      const response = await fetch(base + "/api/agents/me", {
        method: "POST",
        headers,
        body: JSON.stringify(data),
      });

      assert.equal(response.status, 200);
    }

    async function checkApproval(expected: boolean) {
      const saved = await prisma.user.findUniqueOrThrow({
        where: { id: agent.id },
      });

      assert.equal(saved.agentApproved, expected);

      const list = await fetch(base + "/api/agents");

      assert.equal(list.status, 200);
      assert.equal(list.headers.get("cache-control"), "no-store");

      const agents = (await list.json()).data;

      assert.equal(
        agents.some((item: { id: number }) => item.id === agent.id),
        expected
      );

      const detail = await fetch(base + `/api/agents/${agent.id}`);
      assert.equal(detail.status, expected ? 200 : 404);

      const own = await fetch(base + "/api/agents/me", { headers });
      assert.equal(own.status, 200);
      assert.equal((await own.json()).data.agentApproved, expected);
    }

    async function approve() {
      const response = await fetch(
        base + `/api/admin/agents/${agent.id}`,
        {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({ approved: true }),
        }
      );

      assert.equal(response.status, 200);
      await checkApproval(true);
    }

    // First application requires approval.
    await save(profile);
    await checkApproval(false);
    await approve();

    // Identical details keep approval.
    await save(profile);
    await checkApproval(true);

    // Description changes keep approval.
    profile = {
      ...profile,
      agentAbout: "Helping students find affordable rooms.",
    };
    await save(profile);
    await checkApproval(true);

    // Service area changes keep approval.
    profile = { ...profile, agentArea: "Kamayut" };
    await save(profile);
    await checkApproval(true);

    // Phone changes require reapproval.
    profile = { ...profile, agentPhone: "09000000002" };
    await save(profile);
    await checkApproval(false);
    await approve();

    // Adding a photo requires reapproval.
    await save({ ...profile, agentPhoto: photo });
    await checkApproval(false);
    await approve();

    // Omitting the photo preserves it and approval.
    await save(profile);
    await checkApproval(true);

    const saved = await prisma.user.findUniqueOrThrow({
      where: { id: agent.id },
    });

    assert.equal(saved.agentPhoto, photo);

    // Submitting the same photo keeps approval.
    await save({ ...profile, agentPhoto: photo });
    await checkApproval(true);

    // Replacing a photo requires reapproval.
    await save({ ...profile, agentPhoto: replacement });
    await checkApproval(false);
    await approve();

    // Removing a photo requires reapproval.
    await save({ ...profile, agentPhoto: null });
    await checkApproval(false);
    await approve();

    // Saving an already empty photo keeps approval.
    await save({ ...profile, agentPhoto: null });
    await checkApproval(true);

  } finally {
    try {
      await prisma.session.deleteMany({
        where: {
          user: { email: { in: [agentEmail, adminEmail] } },
        },
      });

      await prisma.user.deleteMany({
        where: { email: { in: [agentEmail, adminEmail] } },
      });
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close(error => error ? reject(error) : resolve())
      );

      await prisma.$disconnect();
    }
  }
});