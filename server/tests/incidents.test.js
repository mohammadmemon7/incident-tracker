const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const Service = require("../src/models/Service");
const Incident = require("../src/models/Incident");
const { connectTestDb, clearTestDb, closeTestDb } = require("./testDb");

beforeAll(async () => {
  await connectTestDb();
});

afterEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

describe("Incidents API", () => {
  test("POST /api/incidents creates an incident and ignores client-sent resolvedAt", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });

    const res = await request(app).post("/api/incidents").send({
      title: "502 errors on /login",
      service: svc._id.toString(),
      severity: "high",
      reportedBy: "alice",
      resolvedAt: "2020-01-01T00:00:00.000Z",
    });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("502 errors on /login");
    expect(res.body.service.name).toBe("Auth API");
    expect(res.body.status).toBe("open");
    expect(res.body.resolvedAt).toBeNull();
  });

  test("POST /api/incidents returns 404 for nonexistent service", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    const res = await request(app).post("/api/incidents").send({
      title: "Orphan incident",
      service: fakeId,
      severity: "low",
      reportedBy: "alice",
    });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("POST /api/incidents returns 400 for invalid severity", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });

    const res = await request(app).post("/api/incidents").send({
      title: "Bad severity",
      service: svc._id.toString(),
      severity: "urgent",
      reportedBy: "alice",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.severity).toBeDefined();
  });

  test("GET /api/incidents supports filters and pagination shape", async () => {
    const svc1 = await Service.create({ name: "Auth API", owner: "Platform" });
    const svc2 = await Service.create({ name: "Billing", owner: "Payments" });

    await Incident.create([
      {
        title: "Open high Auth",
        service: svc1._id,
        severity: "high",
        status: "open",
        reportedBy: "alice",
      },
      {
        title: "Open high Auth 2",
        service: svc1._id,
        severity: "high",
        status: "open",
        reportedBy: "bob",
      },
      {
        title: "Resolved low Billing",
        service: svc2._id,
        severity: "low",
        status: "resolved",
        reportedBy: "carol",
      },
    ]);

    const res = await request(app).get(
      `/api/incidents?status=open&severity=high&service=${svc1._id}&page=1&limit=1`
    );

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(1);
    expect(res.body.total).toBe(2);
    expect(res.body.totalPages).toBe(2);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].service.name).toBe("Auth API");
  });

  test("GET /api/incidents returns 400 for invalid filter value", async () => {
    const res = await request(app).get("/api/incidents?status=foo");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("PATCH /api/incidents/:id/status sets resolvedAt when resolved and clears it when reopened", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });
    const inc = await Incident.create({
      title: "Latency spike",
      service: svc._id,
      severity: "medium",
      reportedBy: "alice",
    });

    const resolvedRes = await request(app)
      .patch(`/api/incidents/${inc._id}/status`)
      .send({ status: "resolved" });

    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.status).toBe("resolved");
    expect(resolvedRes.body.resolvedAt).not.toBeNull();

    const reopenedRes = await request(app)
      .patch(`/api/incidents/${inc._id}/status`)
      .send({ status: "open" });

    expect(reopenedRes.status).toBe(200);
    expect(reopenedRes.body.status).toBe("open");
    expect(reopenedRes.body.resolvedAt).toBeNull();
  });

  test("PUT /api/incidents/:id changing only title does NOT clear resolvedAt", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });
    const inc = await Incident.create({
      title: "Initial title",
      service: svc._id,
      severity: "high",
      status: "resolved",
      reportedBy: "alice",
    });
    expect(inc.resolvedAt).not.toBeNull();

    const res = await request(app)
      .put(`/api/incidents/${inc._id}`)
      .send({ title: "Updated title only" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Updated title only");
    expect(res.body.status).toBe("resolved");
    expect(res.body.resolvedAt).toBe(inc.resolvedAt.toISOString());
  });

  test("GET /api/incidents/stats returns counts by status and severity", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });
    await Incident.create([
      {
        title: "Incident one",
        service: svc._id,
        severity: "critical",
        status: "open",
        reportedBy: "alice",
      },
      {
        title: "Incident two",
        service: svc._id,
        severity: "low",
        status: "resolved",
        reportedBy: "bob",
      },
    ]);

    const res = await request(app).get("/api/incidents/stats");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      byStatus: { open: 1, investigating: 0, resolved: 1 },
      bySeverity: { low: 1, medium: 0, high: 0, critical: 1 },
    });
  });
});
