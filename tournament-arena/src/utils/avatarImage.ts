const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_RAW_AVATAR_BYTES = 10 * 1024 * 1024; // 10MB raw before compression
const TARGET_AVATAR_PX = 256;

/**
 * Center-crops and compresses a user-selected gallery image to a 256x256px JPEG data URL
 * so it remains lightweight for Demo Mode localStorage and Supabase Storage uploads.
 */
export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      reject(new Error('শুধুমাত্র JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে।'));
      return;
    }
    if (file.size > MAX_RAW_AVATAR_BYTES) {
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
          const canvas = document.createElement('canvas');
          canvas.width = TARGET_AVATAR_PX;
          canvas.height = TARGET_AVATAR_PX;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('ব্রাউজার ক্যানভাস সাপোর্ট করেনি।'));
            return;
          }

          // Center-crop square region
          const minSide = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - minSide) / 2);
          const sy = Math.floor((img.height - minSide) / 2);

          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, TARGET_AVATAR_PX, TARGET_AVATAR_PX);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            img,
            sx,
            sy,
            minSide,
            minSide,
            0,
            0,
            TARGET_AVATAR_PX,
            TARGET_AVATAR_PX
          );

          const compressed = canvas.toDataURL('image/jpeg', 0.8);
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
