/**
 * Product identity. RIFQ is the product; Temkin236 is its creator and maintainer.
 * Third-party sources and providers are credited where they are used (see /about).
 */
export const PRODUCT = {
  name: "RIFQ",
  nameAr: "رِفْق",
  tagline: "Faith Without Barriers.",
  version: "0.2.0",
  maintainer: "Temkin236",
  maintainerUrl: "https://github.com/Temkin236",
  repository: "https://github.com/Temkin236/-RIFQ",
} as const;

/** Descriptive User-Agent for server-side calls to third-party APIs. */
export const USER_AGENT = `${PRODUCT.name}/${PRODUCT.version} (+${PRODUCT.repository}; maintainer ${PRODUCT.maintainer})`;
