import { route, type RouteConfig } from "@react-router/dev/routes";
import { flatRoutes } from "@react-router/fs-routes";

export default [
  ...(await flatRoutes({
    ignoredRouteFiles: ["routes/agents-md.ts"],
  })),
  route("agents.md", "routes/agents-md.ts", { id: "agents-md" }),
  route("llms.txt", "routes/agents-md.ts", { id: "llms-txt" }),
  route("llms-full.txt", "routes/agents-md.ts", { id: "llms-full-txt" }),
] satisfies RouteConfig;
