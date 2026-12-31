import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  it("ignores an unknown query parameter", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    await agent.post("/media").send({ title: "Heat", type: "movie" });
    const expected = await agent.get("/media");

    const res = await agent.get("/media?genre=drama");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [{ title: "Heat" }, { title: "Dune" }],
      totalItems: 2,
    });
    expect(res.body).toEqual(expected.body);
  });

  describe("filtered by type", () => {
    beforeEach(async () => {
      const items = [
        { title: "Book five", type: "book", status: "completed", rating: 5 },
        { title: "Movie one", type: "movie", status: "completed", rating: 1 },
        { title: "Book two", type: "book", status: "completed", rating: 2 },
        { title: "Series", type: "series", status: "in_progress" },
        { title: "Planned book", type: "book", status: "planned" },
        { title: "Game", type: "game", status: "planned" },
        { title: "Book four", type: "book", status: "completed", rating: 4 },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    it("lists items of all types without the type parameter", async () => {
      const res = await agent.get("/media");

      expect(res.body).toMatchObject({
        items: [
          { title: "Book four" },
          { title: "Game" },
          { title: "Planned book" },
          { title: "Series" },
          { title: "Book two" },
          { title: "Movie one" },
          { title: "Book five" },
        ],
        totalItems: 7,
      });
    });

    it.each([
      ["book", ["Book four", "Planned book", "Book two", "Book five"]],
      ["movie", ["Movie one"]],
      ["series", ["Series"]],
      ["game", ["Game"]],
    ])("lists only the items with type=%s", async (type, titles) => {
      const res = await agent.get(`/media?type=${type}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: titles.map((title) => ({ title, type })),
        totalItems: titles.length,
        totalPages: 1,
      });
    });

    it("lists only the items that match both the type and the status", async () => {
      const res = await agent.get("/media?type=book&status=completed");

      expect(res.body).toMatchObject({
        items: [
          { title: "Book four" },
          { title: "Book two" },
          { title: "Book five" },
        ],
        totalItems: 3,
      });
    });

    it("filters the whole list before it takes a page", async () => {
      const res = await agent.get("/media?type=book&page=2&perPage=3");

      expect(res.body).toMatchObject({
        items: [{ title: "Book five" }],
        page: 2,
        perPage: 3,
        totalItems: 4,
        totalPages: 2,
      });
    });

    it("combines the type with the status, sorting and pages", async () => {
      const res = await agent.get(
        "/media?type=book&status=completed&sortBy=rating&sortOrder=asc&page=1&perPage=2",
      );

      expect(res.body).toMatchObject({
        items: [{ title: "Book two" }, { title: "Book four" }],
        totalItems: 3,
        totalPages: 2,
      });
    });

    it("returns an empty list when no item matches", async () => {
      const res = await agent.get("/media?type=movie&status=planned");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [],
        totalItems: 0,
        totalPages: 0,
      });
    });
  });

  it.each(["type=music", "type=", "type=Book", "type=book&type=movie"])(
    "rejects an invalid type: %s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    },
  );

  describe("sorted by rating", () => {
    beforeEach(async () => {
      const items = [
        { title: "Three", status: "completed", rating: 3 },
        { title: "Older five", status: "completed", rating: 5 },
        { title: "Completed unrated", status: "completed" },
        { title: "One", status: "completed", rating: 1 },
        { title: "Planned", status: "planned" },
        { title: "Newer five", status: "completed", rating: 5 },
      ];
      for (const item of items) {
        await agent.post("/media").send({ type: "book", ...item });
      }
    });

    it.each(["sortBy=rating", "sortBy=rating&sortOrder=desc"])(
      "lists the highest ratings first for %s",
      async (query) => {
        const res = await agent.get(`/media?${query}`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
          items: [
            { title: "Newer five" },
            { title: "Older five" },
            { title: "Three" },
            { title: "One" },
            { title: "Planned" },
            { title: "Completed unrated" },
          ],
        });
      },
    );

    it("lists the lowest ratings first and unrated items last for asc", async () => {
      const res = await agent.get("/media?sortBy=rating&sortOrder=asc");

      expect(res.body).toMatchObject({
        items: [
          { title: "One" },
          { title: "Three" },
          { title: "Newer five" },
          { title: "Older five" },
          { title: "Planned" },
          { title: "Completed unrated" },
        ],
      });
    });

    it("sorts the whole list before it takes a page", async () => {
      const res = await agent.get(
        "/media?sortBy=rating&sortOrder=asc&page=2&perPage=2",
      );

      expect(res.body).toMatchObject({
        items: [{ title: "Newer five" }, { title: "Older five" }],
        totalItems: 6,
        totalPages: 3,
      });
    });

    it("sorts only the items with the requested status", async () => {
      const res = await agent.get(
        "/media?status=completed&sortBy=rating&sortOrder=asc",
      );

      expect(res.body).toMatchObject({
        items: [
          { title: "One" },
          { title: "Three" },
          { title: "Newer five" },
          { title: "Older five" },
          { title: "Completed unrated" },
        ],
        totalItems: 5,
      });
    });

    it("lists the newest items first when no item can have a rating", async () => {
      await agent
        .post("/media")
        .send({ title: "Newer planned", type: "book", status: "planned" });

      const res = await agent.get(
        "/media?status=planned&sortBy=rating&sortOrder=asc",
      );

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [{ title: "Newer planned" }, { title: "Planned" }],
      });
    });
  });

  it.each(["asc", "desc"])(
    "rejects sortOrder=%s without sortBy",
    async (sortOrder) => {
      const res = await agent.get(`/media?sortOrder=${sortOrder}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "sortOrder: sortOrder requires sortBy",
        errors: { sortOrder: ["sortOrder requires sortBy"] },
      });
    },
  );

  it.each([
    ["sortBy", "sortBy=title"],
    ["sortOrder", "sortBy=rating&sortOrder=up"],
  ])("rejects an invalid %s", async (field, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty(`errors.${field}`);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items when filtering by type", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });
});
