const MAX_DIMENSION = 1200;
const QUALITY = 0.85;

/**
 * Shrinks a photo before it travels: a phone takes pictures far larger than any screen of the
 * application. The server checks and encodes it again.
 */
export function resizePicture(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unreadable file'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Unreadable picture'));
      image.onload = () => {
        const ratio = Math.min(
          1,
          MAX_DIMENSION / Math.max(image.width, image.height),
        );
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);
        const context = canvas.getContext('2d')!;
        // JPEG has no transparency: a transparent picture is laid on white.
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) =>
            blob ? resolve(blob) : reject(new Error('Unreadable picture')),
          'image/jpeg',
          QUALITY,
        );
      };
      image.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
