const request = require("supertest");
const app = require("../index");

describe("API Tests", () => {
    test("Should require auth for timeline", async () => {
        const res = await request(app).get("/api/v1/titles/t_1/timeline?from=0&to=100");
        expect(res.status).toBe(401);
    });
});
