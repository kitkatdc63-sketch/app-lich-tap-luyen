import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ImageLightboxProps {
  image: { src: string; title: string } | null;
  onClose: () => void;
}

export function ImageLightbox({ image, onClose }: ImageLightboxProps) {
  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-2xl w-full rounded-2xl bg-[#121620] border border-slate-700 p-3 space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-1">
          <p className="text-sm font-semibold text-white">{image.title}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ảnh minh họa"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <img
          src={image.src}
          alt={image.title}
          className="w-full max-h-[75vh] object-contain rounded-xl bg-black"
        />
      </div>
    </div>
  );
}
