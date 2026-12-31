import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiYaml } from "./openapi.ts";

const OPENAPI_URL = "/openapi.yaml";

// The only paths under /docs that the page needs. swagger-ui-dist also has its
// own index page, which opens an external demo API.
const PAGE_PATHS = new Set([
  "/",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/swagger-ui-bundle.js",
  "/swagger-ui-init.js",
  "/swagger-ui-standalone-preset.js",
  "/swagger-ui.css",
]);

export const docsRouter = Router();

docsRouter.get(OPENAPI_URL, (_req, res) => {
  res.type("application/yaml").send(openApiYaml);
});

docsRouter.get("/docs/index.html", (_req, res) => {
  res.redirect("/docs/");
});
// Compares the raw path, so that "//" or "%2e" cannot reach another file.
docsRouter.use("/docs", (req, _res, next) => {
  if (PAGE_PATHS.has(req.path)) {
    next();
  } else {
    next("router");
  }
});
docsRouter.use("/docs", swaggerUi.serve);
docsRouter.get(
  "/docs",
  swaggerUi.setup(undefined, {
    customSiteTitle: "Mediateka API",
    // Without validatorUrl: null the page can call an online validator.
    swaggerOptions: { url: OPENAPI_URL, validatorUrl: null },
  }),
);
