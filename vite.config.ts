import { defineConfig, type Connect } from "vite";
import { createRecommendationHandler } from "./server/recommendations";
import { pots } from "./src/data/pots";
import { recommendationsPath } from "./src/types/recommendations";

import { createPotInsightsHandler } from "./server/potInsights";
import { sampleOrders } from "./src/data/sampleOrders";
import { potInsightsPath } from "./src/types/potInsights";

const loadPots = () => pots;
const recommend = createRecommendationHandler(loadPots);
const insights = createPotInsightsHandler(loadPots, () => sampleOrders, true);

const recommendations: Connect.NextHandleFunction = async (request, response, next) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const handler = url.pathname === recommendationsPath ? recommend : url.pathname === potInsightsPath ? insights : undefined;
  if (!handler) {
    next();
    return;
  }

  const result = await handler(request.method ?? "", url.searchParams);
  response.statusCode = result.status;
  result.headers.forEach((value, key) => response.setHeader(key, value));
  response.end(await result.text());
};

export default defineConfig({
  plugins: [{
    name: "eatda-recommendations",
    configureServer(server) {
      server.middlewares.use(recommendations);
    },
    configurePreviewServer(server) {
      server.middlewares.use(recommendations);
    },
  }],
});
