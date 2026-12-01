import { isRecord } from "./primitives";

export type Admin = {
  graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

export function hasShopifyAccessDenied(errors: unknown): boolean {
  return (
    Array.isArray(errors) &&
    errors.some(
      (error: unknown) =>
        isRecord(error) && isRecord(error.extensions) && error.extensions.code === "ACCESS_DENIED",
    )
  );
}

export function isShopifyAccessDenied(error: unknown): boolean {
  if (error === "ACCESS_DENIED" || (error instanceof Error && error.message === "ACCESS_DENIED")) {
    return true;
  }
  if (error instanceof Response) return error.status === 401 || error.status === 403;
  if (!isRecord(error)) return false;
  if (isRecord(error.response) && (error.response.code === 401 || error.response.code === 403)) {
    return true;
  }
  if (!isRecord(error.body)) return false;
  const { errors } = error.body;
  return (
    hasShopifyAccessDenied(errors) ||
    (isRecord(errors) && hasShopifyAccessDenied(errors.graphQLErrors))
  );
}
