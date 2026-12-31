import { get } from "node:http";
import type { AddressInfo } from "node:net";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

// Sends the path as it is: supertest normalizes it.
async function rawStatus(path: string): Promise<number | undefined> {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;
    return await new Promise((resolve, reject) => {
      get({ host: "127.0.0.1", port, path, agent: false }, (res) => {
        res.resume();
        resolve(res.statusCode);
      }).on("error", reject);
    });
  } finally {
    server.close();
  }
}

describe("GET /docs", () => {
  it("opens the page and every file that it uses", async () => {
    const page = await request(app).get("/docs/");
    const files = [...page.text.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(
      ([, file]) => `/docs/${file}`,
    );

    expect(page.status).toBe(200);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const res = await request(app).get(file);
      expect(res.status, file).toBe(200);
    }
  });

  it.each([
    "/docs//index.html",
    "/docs/index%2ehtml",
    "/docs/x/../index.html",
    "/docs/swagger-initializer.js",
    "/docs//swagger-initializer.js",
    "/docs/swagger-initializer%2ejs",
  ])("does not serve the demo page of Swagger UI: %s", async (path) => {
    expect(await rawStatus(path)).toBe(404);
  });
});
