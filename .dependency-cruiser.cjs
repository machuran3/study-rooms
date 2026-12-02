/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "core-must-not-depend-on-adapters-or-config",
      comment: "The hexagonal core must be completely isolated from adapters and composition root.",
      severity: "error",
      from: { path: "^src/core" },
      to: { path: "^src/(adapters|config)" },
    },
    {
      name: "core-must-not-depend-on-external-or-node-builtins",
      comment:
        "The core must not import frameworks, HTTP libraries, DB drivers, or Node I/O modules.",
      severity: "error",
      from: { path: "^src/core" },
      to: {
        dependencyTypes: ["npm", "npm-dev", "core"],
      },
    },
    {
      name: "adapters-in-must-not-depend-on-adapters-out-or-config",
      comment: "Driving adapters must only talk to input ports, never directly to driven adapters.",
      severity: "error",
      from: { path: "^src/adapters/in" },
      to: { path: "^src/(adapters/out|config)" },
    },
    {
      name: "adapters-out-must-not-depend-on-adapters-in-or-config",
      comment: "Driven adapters must not depend on driving adapters or composition root.",
      severity: "error",
      from: { path: "^src/adapters/out" },
      to: { path: "^src/(adapters/in|config)" },
    },
    {
      name: "adapters-out-must-not-cross-import",
      comment: "Driven adapter implementations must not import each other.",
      severity: "error",
      from: { path: "^src/adapters/out/([^/]+)" },
      to: {
        path: "^src/adapters/out/([^/]+)",
        pathNot: "^src/adapters/out/$1",
      },
    },
    {
      name: "no-circular-dependencies",
      comment: "Avoid circular dependencies across modules.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: {
      path: "node_modules",
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: "tsconfig.json",
    },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
      mainFields: ["module", "main", "types", "typings"],
    },
  },
};
