/**
 * Transforma una URL de Cloudinary para forzar descarga o visualización.
 *
 * Las imágenes (/image/upload/) soportan transformaciones en el path:
 *   .../image/upload/fl_attachment/v123/folder/file.jpg  → descarga
 *   .../image/upload/fl_inline/v123/folder/file.jpg      → inline
 *
 * Los archivos raw (/raw/upload/) NO soportan transformaciones en el path.
 * Para forzar descarga usamos el query param ?fl_attachment=true.
 * Para visualización, abrimos la URL tal cual (el browser muestra PDFs inline).
 */

export function cloudinaryDownloadUrl(url: string): string {
  if (url.includes('/raw/upload/')) {
    // Raw: usar query param
    const sep = url.includes('?') ? '&' : '?'
    return `${url}${sep}fl_attachment=true`
  }
  // Image: usar transformation en el path
  return url.replace('/upload/', '/upload/fl_attachment/')
}

export function cloudinaryInlineUrl(url: string): string {
  if (url.includes('/raw/upload/')) {
    // Raw: la URL tal cual sirve el archivo con su Content-Type original.
    // El navegador muestra PDFs inline automáticamente.
    return url
  }
  // Image: usar transformation en el path
  return url.replace('/upload/', '/upload/fl_inline/')
}