import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: "./",
});

// Add any custom config to be passed to Jest
const config: Config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  // Each worker can start its own in-memory MongoDB (~300 MB in /tmp, which is
  // RAM-backed on some machines). Uncapped, jest uses one worker per core and
  // can exhaust memory on a laptop.
  maxWorkers: 4,
  // Add more setup options before each test is run
  setupFilesAfterEnv: ["./jest.setup.js"],
  moduleNameMapper: {
    "^UIcomponents/(.*)$": "<rootDir>/app/UIcomponents/$1",
    "^globalStyles/(.*)$": "<rootDir>/app/globalStyles/$1",
    "^serverActions/(.*)$": "<rootDir>/app/serverActions/$1",
    "^assets/(.*)$": "<rootDir>/app/assets/$1",
    "^models/(.*)$": "<rootDir>/app/models/$1",
    "^providers/(.*)$": "<rootDir>/app/providers/$1",
    "^types/(.*)$": "<rootDir>/types/$1",
    "^utils/(.*)$": "<rootDir>/app/utils/$1",
    "^constants/(.*)$": "<rootDir>/app/constants/$1",
    // Map bson to CommonJS version
    "^bson$": "<rootDir>/node_modules/bson/lib/bson.cjs",
  },
  testPathIgnorePatterns: [
    "<rootDir>/__tests__/__mocks__/",
    // The exercise bank runs every code task through the real grader
    // (TypeScript compiler + QuickJS) and takes over a minute — most of the
    // whole suite. It has its own command, `npm run test:content`, which CI
    // and `npm run verify` run too, so it still guards every push.
    ...(process.env.JEST_CONTENT === "1" ? [] : ["<rootDir>/__tests__/content/"]),
  ],
  transformIgnorePatterns: [
    "/node_modules/(?!(react-session-hooks|jose|next-auth|@auth)/)"
  ],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async.
// next/jest overrides transformIgnorePatterns, so we patch the generated config to keep our
// ESM allowlist (next-auth v5 and friends ship untranspiled ESM that jest must transform).
const jestConfig = async () => {
  const generated = await createJestConfig(config)();
  return {
    ...generated,
    // mongodb: driver 7 loads "os" with a dynamic import(), which jest's
    // sandbox refuses unless it is compiled to a require. Untransformed, every
    // connection fails with "Missing required sub-document 'driver'".
    transformIgnorePatterns: [
      "/node_modules/(?!(react-session-hooks|jose|next-auth|@auth|@panva|preact|preact-render-to-string|oauth4webapi|mongodb)/)",
      "^.+\\.module\\.(css|sass|scss)$",
    ],
  };
};

export default jestConfig;
