export const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
export const ALLOWED_LABEL = "JPG, JPEG, PNG, WEBP";

export function isAllowedImage(file: File): boolean {
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  return ALLOWED_EXTENSIONS.includes(ext);
}
const CHUNK_SIZE = 3 * 1024 * 1024; // 3MB, may margin sa 4.5MB ng Vercel
const MAX_RETRIES = 3;

export async function uploadInChunks(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const uploadId = crypto.randomUUID();
  const total = Math.ceil(file.size / CHUNK_SIZE);

  // Sunud-sunod (hindi parallel) para tama ang assembly sa Laravel.
  for (let index = 0; index < total; index++) {
    const blob = file.slice(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE);

    let lastErr: Error | null = null;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const fd = new FormData();
        fd.set("upload_id", uploadId);
        fd.set("index", String(index));
        fd.set("total", String(total));
        fd.set("ext", ext);
        fd.set("chunk", blob, file.name);

        const res = await fetch("/api/admin/uploads/chunk", {
          method: "POST",
          body: fd,
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Chunk upload failed");
        }

        lastErr = null;
        onProgress?.((index + 1) / total);
        break;
      } catch (e) {
        lastErr = e as Error;
      }
    }
    if (lastErr) throw lastErr;
  }

  return uploadId;
}
