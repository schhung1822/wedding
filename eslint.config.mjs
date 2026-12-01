import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      "react-hooks/exhaustive-deps": "off",
      // Quy tắc mới (cho React Compiler) đi kèm eslint-config-next 16. Code hiệu ứng 3D/GSAP hiện tại
      // sửa trực tiếp đối tượng three.js nên chỉ để mức cảnh báo, sửa dần khi đụng tới các file đó.
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
