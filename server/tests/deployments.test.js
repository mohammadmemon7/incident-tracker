const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const Service = require("../src/models/Service");
const Deployment = require("../src/models/Deployment");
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

describe("Deployments API", () => {
  test("POST /api/deployments creates a deployment (201)", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });

    const res = await request(app).post("/api/deployments").send({
      service: svc._id.toString(),
      version: "v1.4.2",
      environment: "production",
      status: "success",
      deployedBy: "ci-bot",
    });

    expect(res.status).toBe(201);
    expect(res.body.version).toBe("v1.4.2");
    expect(res.body.service.name).toBe("Auth API");
  });

  test("POST /api/deployments returns 404 for nonexistent service", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    const res = await request(app).post("/api/deployments").send({
      service: fakeId,
      version: "v1.0.0",
      environment: "staging",
      deployedBy: "ci-bot",
    });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("POST /api/deployments returns 400 for invalid enum", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });

    const res = await request(app).post("/api/deployments").send({
      service: svc._id.toString(),
      version: "v1.0.0",
      environment: "preview",
      deployedBy: "ci-bot",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.environment).toBeDefined();
  });

  test("GET /api/deployments filters by service", async () => {
    const svc1 = await Service.create({ name: "Auth API", owner: "Platform" });
    const svc2 = await Service.create({ name: "Billing", owner: "Payments" });

    await Deployment.create([
      {
        service: svc1._id,
        version: "v1.0.0",
        environment: "staging",
        deployedBy: "ci-bot",
      },
      {
        service: svc2._id,
        version: "v2.0.0",
        environment: "production",
        deployedBy: "ci-bot",
      },
    ]);

    const res = await request(app).get(`/api/deployments?service=${svc1._id}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].version).toBe("v1.0.0");
    expect(res.body.data[0].service.name).toBe("Auth API");
  });

  test("DELETE /api/deployments/:id deletes a deployment", async () => {
    const svc = await Service.create({ name: "Auth API", owner: "Platform" });
    const deployment = await Deployment.create({
      service: svc._id,
      version: "v1.0.0",
      environment: "production",
      deployedBy: "ci-bot",
    });

    const res = await request(app).delete(
      `/api/deployments/${deployment._id}`
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Deployment deleted." });
    await expect(Deployment.findById(deployment._id)).resolves.toBeNull();
  });

  test("DELETE /api/deployments/:id returns 400 for invalid id", async () => {
    const res = await request(app).delete("/api/deployments/not-a-valid-id");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("DELETE /api/deployments/:id returns 404 when not found", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await request(app).delete(`/api/deployments/${missingId}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("a service can be deleted after its last deployment is removed", async () => {
    const service = await Service.create({
      name: "Temporary API",
      owner: "Platform",
    });
    const deployment = await Deployment.create({
      service: service._id,
      version: "v1.0.0",
      environment: "production",
      deployedBy: "ci-bot",
    });

    const deploymentRes = await request(app).delete(
      `/api/deployments/${deployment._id}`
    );
    expect(deploymentRes.status).toBe(200);

    const serviceRes = await request(app).delete(
      `/api/services/${service._id}`
    );

    expect(serviceRes.status).toBe(200);
    await expect(Service.findById(service._id)).resolves.toBeNull();
  });
});
