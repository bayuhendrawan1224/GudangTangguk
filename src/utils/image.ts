/**
 * Compresses an uploaded image file to a compact JPEG data URL so it fits
 * comfortably inside JSONB records without bloating database payloads.
 */
export function compressImageFile(file: File, maxDimension = 720, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Format gambar tidak didukung.'));
        return;
      }
      const fallbackDataUrl = reader.result;
      const img = new Image();
      img.onerror = () => resolve(fallbackDataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallbackDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(fallbackDataUrl);
        }
      };
      img.src = fallbackDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
