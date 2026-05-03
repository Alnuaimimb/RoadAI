type RequestLike = {
  headers: Pick<Headers, "get">;
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export function getConfiguredAppUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!value) {
    return null;
  }

  return stripTrailingSlash(value);
}

export function resolveAppUrl(request?: RequestLike): string {
  const configured = getConfiguredAppUrl();
  if (configured) {
    return configured;
  }

  const host =
    request?.headers.get("x-forwarded-host") ??
    request?.headers.get("host") ??
    "";
  if (!host) {
    return "";
  }

  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  const forwardedProto = request?.headers.get("x-forwarded-proto")?.trim();
  const protocol =
    forwardedProto || (LOCAL_HOSTS.has(hostname) ? "http" : "https");

  return stripTrailingSlash(`${protocol}://${host}`);
}
