import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  d1Execute,
  d1QueryOne,
  isDatabaseConfigured,
} from "@/lib/server/d1";

export interface R2ObjectLike {
  body: ReadableStream<Uint8Array> | null;
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
    }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectLike | null>;
  delete(key: string): Promise<void>;
}

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for("__cloudflare-context__");

async function getR2ImagesBucket(): Promise<R2BucketLike | null> {
  const globalContext = (
    globalThis as Record<
      symbol,
      { env?: { IMAGES?: R2BucketLike } } | undefined
    >
  )[CLOUDFLARE_CONTEXT_SYMBOL];
  if (
    globalContext?.env?.IMAGES &&
    typeof globalContext.env.IMAGES.put === "function"
  ) {
    return globalContext.env.IMAGES;
  }

  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as { IMAGES?: R2BucketLike } | undefined;
    if (env?.IMAGES && typeof env.IMAGES.put === "function") {
      return env.IMAGES;
    }
  } catch {
    // Outside Cloudflare Workers context
  }
  return null;
}

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

const MAX_R2_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB
const MAX_D1_UPLOAD_BYTES = 700 * 1024; // 700 KiB for cardless D1 row limit

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function validateUploadFile(
  contentType: string,
  byteLength: number,
  maxBytes = MAX_R2_UPLOAD_BYTES
): { ok: true; ext: string; contentType: string } | { ok: false; error: string } {
  const normalized = contentType.toLowerCase().split(";")[0].trim();
  const ext = ALLOWED_MIME_TYPES.get(normalized);
  if (!ext) {
    return {
      ok: false,
      error: "Unsupported image format. Upload JPEG, PNG, WebP, or AVIF.",
    };
  }
  if (byteLength <= 0 || byteLength > maxBytes) {
    const limitLabel =
      maxBytes < 1024 * 1024
        ? `${Math.round(maxBytes / 1024)} KB`
        : `${Math.round(maxBytes / (1024 * 1024))} MB`;
    return {
      ok: false,
      error: `Image size must be between 1 byte and ${limitLabel}.`,
    };
  }
  return { ok: true, ext, contentType: normalized };
}

function getLocalUploadsDir(): {
  fs: typeof import("node:fs");
  path: typeof import("node:path");
  dir: string;
} | null {
  try {
    const getBuiltin = (
      process as unknown as {
        getBuiltinModule?: (id: string) => unknown;
      }
    ).getBuiltinModule;
    if (typeof getBuiltin !== "function") return null;
    const fs = getBuiltin("node:fs") as typeof import("node:fs") | undefined;
    const path = getBuiltin("node:path") as
      | typeof import("node:path")
      | undefined;
    if (!fs || !path) return null;
    return {
      fs,
      path,
      dir: path.resolve(process.cwd(), "public", "uploads"),
    };
  } catch {
    return null;
  }
}

export async function uploadImageAsset(params: {
  folder: "products" | "categories" | "banners";
  bytes: Uint8Array;
  contentType: string;
}): Promise<{ url: string; key: string; storage: "r2" | "d1" | "local" }> {
  const bucket = await getR2ImagesBucket();
  const validation = validateUploadFile(
    params.contentType,
    params.bytes.byteLength,
    bucket ? MAX_R2_UPLOAD_BYTES : MAX_D1_UPLOAD_BYTES
  );
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const key = `${params.folder}/${Date.now()}-${crypto.randomUUID()}.${validation.ext}`;

  if (bucket) {
    await bucket.put(key, params.bytes, {
      httpMetadata: {
        contentType: validation.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      },
    });
    return {
      url: `/api/media/${key}`,
      key,
      storage: "r2",
    };
  }

  if (await isDatabaseConfigured()) {
    await d1Execute(
      `INSERT INTO media_assets (key, content_type, data_base64, size_bytes, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        key,
        validation.contentType,
        bytesToBase64(params.bytes),
        params.bytes.byteLength,
        new Date().toISOString(),
      ]
    );
    return {
      url: `/api/media/${key}`,
      key,
      storage: "d1",
    };
  }

  const local = getLocalUploadsDir();
  if (!local) {
    throw new Error("No image storage backend is configured.");
  }

  const targetPath = local.path.resolve(local.dir, key);
  local.fs.mkdirSync(local.path.dirname(targetPath), { recursive: true });
  local.fs.writeFileSync(targetPath, params.bytes);

  return {
    url: `/uploads/${key}`,
    key,
    storage: "local",
  };
}

export async function readImageAsset(key: string): Promise<{
  bytes: ArrayBuffer;
  contentType: string;
  cacheControl: string;
} | null> {
  const sanitizedKey = key.replace(/^\/+/, "");
  if (!sanitizedKey || sanitizedKey.includes("..")) {
    return null;
  }

  const bucket = await getR2ImagesBucket();
  if (bucket) {
    const obj = await bucket.get(sanitizedKey);
    if (!obj) return null;
    return {
      bytes: await obj.arrayBuffer(),
      contentType: obj.httpMetadata?.contentType || "application/octet-stream",
      cacheControl:
        obj.httpMetadata?.cacheControl || "public, max-age=31536000, immutable",
    };
  }

  if (await isDatabaseConfigured()) {
    const row = await d1QueryOne<{
      content_type: string;
      data_base64: string;
    }>("SELECT content_type, data_base64 FROM media_assets WHERE key = ?", [
      sanitizedKey,
    ]);
    if (row) {
      return {
        bytes: base64ToArrayBuffer(row.data_base64),
        contentType: row.content_type || "image/jpeg",
        cacheControl: "public, max-age=31536000, immutable",
      };
    }
  }

  const local = getLocalUploadsDir();
  if (!local) return null;
  const targetPath = local.path.resolve(local.dir, sanitizedKey);
  if (!targetPath.startsWith(local.dir) || !local.fs.existsSync(targetPath)) {
    return null;
  }
  const buf = local.fs.readFileSync(targetPath);
  const ext = local.path.extname(targetPath).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".avif"
          ? "image/avif"
          : "image/jpeg";
  return {
    bytes: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    contentType,
    cacheControl: "public, max-age=31536000, immutable",
  };
}
