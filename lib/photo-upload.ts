import { uploadPrivateFileToBucket } from "./db/server";
import { PersistenceError, REPORT_PHOTO_STORAGE_BUCKET } from "./persistence";

export const MAX_REPORT_PHOTOS = 3;
export const MAX_REPORT_PHOTO_BYTES = 8 * 1024 * 1024;

const allowedPhotoTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export type UploadedReportPhoto = {
  storagePath: string;
  photoRole: "face" | "side" | "concern_area" | "other";
};

export class PhotoUploadError extends PersistenceError {
  constructor(message: string, publicMessage = message) {
    super(message, publicMessage);
    this.name = "PhotoUploadError";
  }
}

function isRealFile(value: FormDataEntryValue): value is File {
  return typeof File !== "undefined" && value instanceof File && value.size > 0;
}

export function extractReportPhotoFiles(values: FormDataEntryValue[]): File[] {
  const files = values.filter(isRealFile);

  if (files.length > MAX_REPORT_PHOTOS) {
    throw new PhotoUploadError(
      `Too many report photos: ${files.length}`,
      "Please upload between 1 and 3 photos.",
    );
  }

  for (const file of files) {
    if (!allowedPhotoTypes.has(file.type)) {
      throw new PhotoUploadError(
        `Unsupported report photo type: ${file.type || "unknown"}`,
        "Please upload JPG, PNG, or WebP photos only.",
      );
    }

    if (file.size > MAX_REPORT_PHOTO_BYTES) {
      throw new PhotoUploadError(
        `Report photo too large: ${file.size}`,
        "Each photo must be 8MB or smaller.",
      );
    }
  }

  return files;
}

function fileExtension(file: File): string {
  return allowedPhotoTypes.get(file.type) ?? "jpg";
}

function photoRoleForIndex(index: number): UploadedReportPhoto["photoRole"] {
  if (index === 0) return "face";
  if (index === 1) return "side";
  if (index === 2) return "concern_area";
  return "other";
}

export function buildReportPhotoStoragePath(reportId: string, index: number, file: File): string {
  const uniquePart = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${index}`;
  return `reports/${reportId}/${index + 1}-${uniquePart}.${fileExtension(file)}`;
}

export async function uploadReportPhotos(
  reportId: string,
  files: File[],
): Promise<UploadedReportPhoto[]> {
  const uploadedPhotos: UploadedReportPhoto[] = [];

  for (const [index, file] of files.entries()) {
    const storagePath = buildReportPhotoStoragePath(reportId, index, file);
    await uploadPrivateFileToBucket(REPORT_PHOTO_STORAGE_BUCKET, storagePath, file);
    uploadedPhotos.push({
      storagePath,
      photoRole: photoRoleForIndex(index),
    });
  }

  return uploadedPhotos;
}
