import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTypeScript,
  // Build artifacts: `next build` output and `vercel build` output. Linting
  // minified bundles reports thousands of rules that do not apply to source.
  { ignores: [".next/**", ".vercel/**", "node_modules/**", "backend/.venv/**"] },
];

export default eslintConfig;
