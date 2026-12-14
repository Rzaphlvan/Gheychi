// Passenger-compatible CommonJS entry point for cPanel Node.js Selector.
// Passenger provides PORT; Next.js handles all pages and API routes.
const { createServer } = require("node:http");
const next = require("next");

const port = Number.parseInt(process.env.PORT || "3000", 10);
const app = next({ dev: false });
const handle = app.getRequestHandler();

app.prepare()
  .then(() => {
    createServer((request, response) => handle(request, response))
      .listen(port, () => console.log(`[tiyma] Next.js listening on port ${port}`));
  })
  .catch((error) => {
    console.error("[tiyma] Failed to start Next.js", error);
    process.exit(1);
  });
