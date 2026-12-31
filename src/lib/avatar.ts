import { useEffect, useState } from "react";

const AVATAR_EVENT = "karine-avatar-updated";

function storageKey(userId?: string | null) {
  return userId ? `karine_avatar_${userId}` : "karine_avatar_default";
}

export function getStoredAvatar(userId?: string | null): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
}

export function setStoredAvatar(userId: string | null | undefined, dataUrl: string | null) {
  if (typeof window === "undefined") return;
  try {
    const key = storageKey(userId);
    if (dataUrl) {
      window.localStorage.setItem(key, dataUrl);
    } else {
      window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new CustomEvent(AVATAR_EVENT, { detail: { userId, dataUrl } }));
  } catch {
    // ignore storage quota errors
  }
}

export function useUserAvatar(userId?: string | null) {
  const [avatar, setAvatar] = useState<string | null>(() => getStoredAvatar(userId));

  useEffect(() => {
    setAvatar(getStoredAvatar(userId));
  }, [userId]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ userId?: string | null; dataUrl: string | null }>).detail;
      if (!detail || detail.userId === userId) {
        setAvatar(detail ? detail.dataUrl : getStoredAvatar(userId));
      }
    };
    window.addEventListener(AVATAR_EVENT, handler);
    return () => window.removeEventListener(AVATAR_EVENT, handler);
  }, [userId]);

  return avatar;
}

export function resizeAvatarImage(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Не удалось загрузить изображение"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Не удалось обработать изображение"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
