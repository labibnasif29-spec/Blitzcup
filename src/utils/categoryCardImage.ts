const ALLOWED_CARD_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_RAW_CARD_BYTES = 10 * 1024 * 1024; // 10MB raw before compression
const MAX_CARD_WIDTH = 640;
const JPEG_QUALITY = 0.82;

/**
 * Resizes and compresses a category card artwork image via an offscreen canvas
 * (max width 640px, JPEG quality 0.82) so all 4 images stay lightweight in localStorage.
 */
export function compressCategoryCardImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_CARD_IMAGE_TYPES.includes(file.type)) {
      reject(new Error('শুধুমাত্র JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে।'));
      return;
    }
    if (file.size > MAX_RAW_CARD_BYTES) {
      reject(new Error('ছবির সাইজ ১০MB এর কম হতে হবে।'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবিটি পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('ছবিটি প্রসেস করা যায়নি।'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('সঠিক ছবি ফাইল সিলেক্ট করুন।'));
      img.onload = () => {
        try {
          const scale =
            img.width > MAX_CARD_WIDTH ? MAX_CARD_WIDTH / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('ব্রাউজার ক্যানভাস সাপোর্ট করেনি।'));
            return;
          }

          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const compressed = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
          resolve(compressed);
        } catch {
          reject(new Error('ছবি কম্প্রেস করতে সমস্যা হয়েছে।'));
        }
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}
