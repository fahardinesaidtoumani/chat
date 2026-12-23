export interface ValidatedImageFormat {
  extension: 'png' | 'jpg' | 'gif' | 'webp'
  mimeType: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp'
}

export function detectImageFormat(
  buffer: Buffer,
  declaredMimeType: string
): ValidatedImageFormat | null
