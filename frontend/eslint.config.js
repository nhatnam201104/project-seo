import js from "@eslint/js";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import globals from "globals";

export const USE_EFFECT_BASELINE = [
  "app/components/landing/MenuOverlay.tsx",
  "app/components/landing/useShowcasePreview.ts",
  "app/components/storefront/product/ProductLightbox.tsx",
  "app/components/storefront/product/ProductStickyCtaBar.tsx",
  "app/components/storefront/StorefrontHeader.tsx",
  "app/components/store/Toaster.tsx",
  "app/features/address/hooks/useVnUnits.ts",
  "app/features/admin-brands/components/BrandManagement.tsx",
  "app/features/admin-categories/components/CategoryManagement.tsx",
  "app/features/admin-dashboard/components/AdminDashboard.tsx",
  "app/features/admin-dashboard/hooks/useAdminTheme.ts",
  "app/features/admin-products/components/ProductManagement.tsx",
  "app/features/admin-shared/components/AdminDrawer.tsx",
  "app/features/admin-shared/components/AdminResourceWorkspace.tsx",
  "app/features/admin-shell/components/AdminSidebar.tsx",
  "app/features/admin-shell/hooks/useAdminSidebar.ts",
  "app/features/auth/hooks/useRetryCountdown.ts",
  "app/features/cart/components/CartPage.tsx",
  "app/features/cart/components/CartSummary.tsx",
  "app/features/cart/components/ClearCartDialog.tsx",
  "app/features/cart/components/MiniCartDrawer.tsx",
  "app/features/cart/context/CartProvider.tsx",
  "app/features/storefront-brands/components/StorefrontBrandDirectory.tsx",
  "app/features/storefront-home/components/HomeCuratedShowcase.tsx",
  "app/features/storefront-products/components/PlpFilterDrawer.tsx",
  "app/features/storefront-products/components/PlpStickyToolbar.tsx",
  "app/hooks/useClock.ts",
  "app/hooks/useGsapContext.ts",
  "app/hooks/useLenis.ts",
  "app/hooks/useMounted.ts",
  "app/root.tsx",
  "app/routes/account.addresses.tsx",
  "app/routes/account.profile.tsx",
  "app/routes/account.tsx",
  "app/routes/brands.$slug.tsx",
  "app/routes/categories.$slug.tsx",
  "app/routes/landing.tsx",
  "app/routes/products.$slug.tsx",
  "app/routes/products.tsx",
  "app/routes/verify.tsx",
];

const USE_EFFECT_MESSAGE =
  "useEffect mới bị cấm (ratchet). Effect chạy sau render, gây waterfall/flash và dễ lệch state. " +
  "Thay bằng: dữ liệu server → loader/action/useFetcher; trạng thái chia sẻ được → URL searchParams; " +
  "giá trị suy ra từ props/state → tính trực tiếp khi render (useMemo nếu nặng); phản ứng hành động người dùng → event handler; " +
  "reset state khi đổi thực thể → đổi `key`; đăng ký nguồn ngoài (window, storage, media query) → useSyncExternalStore.";

const EMOJI_MESSAGE =
  "Không dùng emoji thay icon trong JSX. Dùng SVG vector (component Icon) kèm aria-label/aria-hidden phù hợp.";

const EMOJI_PATTERN = "/[\\p{Emoji_Presentation}\\u{FE0F}]/u";

const EMOJI_SELECTORS = [
  `JSXText[value=${EMOJI_PATTERN}]`,
  `JSXAttribute > Literal[value=${EMOJI_PATTERN}]`,
  `JSXExpressionContainer > Literal[value=${EMOJI_PATTERN}]`,
  `JSXExpressionContainer > TemplateLiteral > TemplateElement[value.raw=${EMOJI_PATTERN}]`,
].map((selector) => ({ selector, message: EMOJI_MESSAGE }));

const USE_EFFECT_SELECTORS = [
  "CallExpression[callee.type='Identifier'][callee.name='useEffect']",
  "CallExpression[callee.type='MemberExpression'][callee.property.name='useEffect']",
  "ImportSpecifier[imported.name='useEffect']",
].map((selector) => ({ selector, message: USE_EFFECT_MESSAGE }));

/**
 * ESLint flat config (ESLint 9) cho React Router v7 + React 19 + TypeScript.
 * Không bật type-checked rules để lint chạy nhanh và không cần TS project service.
 */
export default tseslint.config(
  {
    ignores: ["build/", ".react-router/", "coverage/", "node_modules/"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat["jsx-runtime"],
  jsxA11y.flatConfigs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // React 19 + jsx-runtime: không cần import React trong scope JSX.
      "react/react-in-jsx-scope": "off",
      // Dùng TypeScript types thay cho prop-types.
      "react/prop-types": "off",
      // Chỉ kiểm tra ARIA role trên DOM elements; bỏ qua props "role" của
      // component tự định nghĩa (vd RoleGate role="ADMIN" là API domain).
      "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
      // Cho phép bỏ qua biến/tham số không dùng nếu prefix bằng "_".
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "no-restricted-syntax": ["error", ...USE_EFFECT_SELECTORS, ...EMOJI_SELECTORS],
    },
  },
  {
    files: USE_EFFECT_BASELINE,
    rules: {
      "no-restricted-syntax": ["error", ...EMOJI_SELECTORS],
    },
  },
);
