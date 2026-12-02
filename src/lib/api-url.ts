
export function getApiUrl(): string {
  const url =
    process.env.LARAVEL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL;

  if (!url) {
    throw new Error(
      "API_URL is not configured. Please set LARAVEL_API_URL."
    );
  }

  return url.replace(/\/$/, "");
}
