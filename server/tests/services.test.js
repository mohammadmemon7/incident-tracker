const request = require("supertest");
const app = require("../src/app");
const Service = require("../src/models/Service");
const Incident = require("../src/models/Incident");
const { connectTestDb, clearTestDb, closeTestDb } = require("./testDb");

beforeAll(async () => {
  await connectTestDb();
  await Service.init();
});

afterEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

describe("Services API", () => {
  test("POST /api/services creates a service (201)", async () => {
    const res = await request(app).post("/api/services").send({
      name: "Auth API",
      owner: "Platform Team",
      environment: "production",
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: "Auth API",
      owner: "Platform Team",
      environment: "production",
      status: "operational",
    });
    expect(res.body._id).toBeDefined();
  });

  test("POST /api/services returns 400 when required field is missing", async () => {
    const res = await request(app).post("/api/services").send({
      name: "Auth API",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.owner).toBeDefined();
  });

  test("POST /api/services returns 409 on duplicate service name", async () => {
    await Service.create({ name: "Billing API", owner: "Payments" });

    const res = await request(app).post("/api/services").send({
      name: "Billing API",
      owner: "Other Team",
    });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: "Duplicate value for name.",
    });
  });

  test("GET /api/services/:id returns service by id", async () => {
    const created = await Service.create({
      name: "Gateway",
      owner: "Core Infra",
    });

    const res = await request(app).get(`/api/services/${created._id}`);

    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Gateway");
  });

  test("GET /api/services/:id returns 400 for invalid id", async () => {
    const res = await request(app).get("/api/services/not-a-valid-id");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("PUT /api/services/:id updates a service", async () => {
    const created = await Service.create({
      name: "Search API",
      owner: "Search Team",
    });

    const res = await request(app)
      .put(`/api/services/${created._id}`)
      .send({ status: "degraded" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("degraded");
  });

  test("DELETE /api/services/:id deletes an unused service", async () => {
    const created = await Service.create({
      name: "Temp Service",
      owner: "Platform",
    });

    const res = await request(app).delete(`/api/services/${created._id}`);

    expect(res.status).toBe(200);
    const found = await Service.findById(created._id);
    expect(found).toBeNull();
  });

  test("DELETE /api/services/:id returns 409 when incidents exist", async () => {
    const svc = await Service.create({
      name: "Orders API",
      owner: "Commerce",
    });
    await Incident.create({
      title: "Orders timeout",
      service: svc._id,
      severity: "high",
      reportedBy: "alice",
    });

    const res = await request(app).delete(`/api/services/${svc._id}`);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });
});
