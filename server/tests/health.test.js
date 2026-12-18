const request = require("supertest");
const app = require("../src/app");

describe("Health and unknown routes", () => {
  test("GET /api/health returns 200 ok", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  test("unknown route returns 404 with standard error shape", async () => {
    const res = await request(app).get("/api/unknown-route");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: expect.stringContaining("Route not found"),
    });
  });
});
