/**
 * Transforma una URL de Cloudinary para forzar descarga o visualización inline.
 *
 * Cloudinary ignora el atributo `download` de <a> cuando es cross-origin.
 * En su lugar, usamos las transformation flags `fl_attachment` (forzar
 * Content-Disposition: attachment) y `fl_inline` (forzar inline).
 *
 * URL normal:    .../upload/v123/folder/file.jpg
 * Download:      .../upload/fl_attachment/v123/folder/file.jpg
 * Inline:        .../upload/fl_inline/v123/folder/file.jpg
 */
export function cloudinaryDownloadUrl(url: string): string {
  return url.replace('/upload/', '/upload/fl_attachment/')
}

export function cloudinaryInlineUrl(url: string): string {
  return url.replace('/upload/', '/upload/fl_inline/')
}