const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC = __dirname;
const DATA_FILE = path.join(__dirname, "reviews.json");
const CRITERIA = [
  "parking",
  "green",
  "pollution",
  "transport",
  "safety",
  "infrastructure",
];

// ─── MIME types ───────────────────────────────────────────────────────────────
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function readData() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function serveStatic(res, filePath) {
  const ext = path.extname(filePath);
  const mime = MIME[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(PUBLIC, "index.html"), (e, html) => {
        if (e) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(html);
      });
      return;
    }
    res.writeHead(200, { "Content-Type": mime });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(raw || "{}"));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function getReviews(req, res, neighborhoodId) {
  const reviews = readData();
  const data = neighborhoodId
    ? reviews.filter((r) => r.neighborhoodId === neighborhoodId)
    : reviews;
  send(res, 200, { success: true, data, total: data.length });
}

async function postReview(req, res) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return send(res, 400, { success: false, error: "Invalid JSON" });
  }

  const { neighborhoodId, neighborhoodName, scores, comment, author } = body;

  if (!neighborhoodId || !neighborhoodName || !scores)
    return send(res, 400, {
      success: false,
      error: "neighborhoodId, neighborhoodName და scores სავალდებულოა",
    });

  for (const key of CRITERIA) {
    const val = scores[key];
    if (typeof val !== "number" || val < 1 || val > 5)
      return send(res, 400, {
        success: false,
        error: `scores.${key} უნდა იყოს 1-5 შორის`,
      });
  }

  const review = {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    neighborhoodId,
    neighborhoodName,
    scores,
    comment: (comment || "").trim().slice(0, 500),
    author: (author || "ანონიმური").trim().slice(0, 50),
    createdAt: new Date().toISOString(),
    date: new Date().toLocaleDateString("ka-GE"),
  };

  const reviews = readData();
  reviews.push(review);
  writeData(reviews);
  send(res, 201, { success: true, data: review });
}

function getStats(req, res, neighborhoodId) {
  const all = readData();

  if (neighborhoodId) {
    const reviews = all.filter((r) => r.neighborhoodId === neighborhoodId);
    if (!reviews.length)
      return send(res, 200, {
        success: true,
        data: null,
        message: "შეფასებები არ მოიძებნა",
      });

    const criteriaAvgs = {};
    for (const c of CRITERIA)
      criteriaAvgs[c] = parseFloat(
        (
          reviews.reduce((s, r) => s + (r.scores[c] || 0), 0) / reviews.length
        ).toFixed(2),
      );
    const overall = parseFloat(
      (
        Object.values(criteriaAvgs).reduce((a, b) => a + b, 0) / CRITERIA.length
      ).toFixed(2),
    );

    return send(res, 200, {
      success: true,
      data: {
        id: neighborhoodId,
        name: reviews[0].neighborhoodName,
        count: reviews.length,
        overall,
        criteria: criteriaAvgs,
        recentComments: reviews
          .filter((r) => r.comment)
          .slice(-5)
          .reverse()
          .map((r) => ({ author: r.author, comment: r.comment, date: r.date })),
      },
    });
  }

  const map = {};
  for (const r of all) {
    if (!map[r.neighborhoodId])
      map[r.neighborhoodId] = {
        id: r.neighborhoodId,
        name: r.neighborhoodName,
        reviews: [],
      };
    map[r.neighborhoodId].reviews.push(r);
  }

  const stats = Object.values(map)
    .map((n) => {
      const count = n.reviews.length;
      const criteriaAvgs = {};
      for (const c of CRITERIA)
        criteriaAvgs[c] = parseFloat(
          (
            n.reviews.reduce((s, r) => s + (r.scores[c] || 0), 0) / count
          ).toFixed(2),
        );
      const overall = parseFloat(
        (
          Object.values(criteriaAvgs).reduce((a, b) => a + b, 0) /
          CRITERIA.length
        ).toFixed(2),
      );
      return { id: n.id, name: n.name, count, overall, criteria: criteriaAvgs };
    })
    .sort((a, b) => b.overall - a.overall);

  send(res, 200, { success: true, data: stats, totalReviews: all.length });
}

const ROUTES = [
  {
    method: "GET",
    pattern: /^\/api\/reviews\/([^/]+)$/,
    handler: (q, r, m) => getReviews(q, r, m[1]),
  },
  {
    method: "GET",
    pattern: /^\/api\/reviews$/,
    handler: (q, r) => getReviews(q, r, null),
  },
  { method: "POST", pattern: /^\/api\/reviews$/, handler: postReview },
  {
    method: "GET",
    pattern: /^\/api\/stats\/([^/]+)$/,
    handler: (q, r, m) => getStats(q, r, m[1]),
  },
  {
    method: "GET",
    pattern: /^\/api\/stats$/,
    handler: (q, r) => getStats(q, r, null),
  },
];

const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];

  for (const route of ROUTES) {
    if (req.method !== route.method) continue;
    const match = url.match(route.pattern);
    if (match) {
      route.handler(req, res, match);
      return;
    }
  }

  if (req.method === "GET") {
    const filePath =
      url === "/" ? path.join(PUBLIC, "index.html") : path.join(PUBLIC, url);
    if (!filePath.startsWith(PUBLIC)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    serveStatic(res, filePath);
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
