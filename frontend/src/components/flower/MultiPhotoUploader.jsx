import React, { useRef, useState } from 'react';
import { useI18n } from '../../contexts/I18nContext';
import { Camera, Upload, Trash2, AlertCircle, ImagePlus } from 'lucide-react';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.82;
const MAX_DECODED_BYTES = 4 * 1024 * 1024;

const PART_OPTIONS = [
  { value: 'flower', labelKey: 'flowerIntel.partFlower', fallback: 'Flower' },
  { value: 'leaf', labelKey: 'flowerIntel.partLeaf', fallback: 'Leaf' },
  { value: 'whole_plant', labelKey: 'flowerIntel.partWhole', fallback: 'Whole Plant' },
  { value: 'stem', labelKey: 'flowerIntel.partStem', fallback: 'Stem' },
  { value: 'root', labelKey: 'flowerIntel.partRoot', fallback: 'Root' },
  { value: 'other', labelKey: 'flowerIntel.partOther', fallback: 'Other' }
];

export const compressImageFileToJpegDataUrl = (file) =>
  new Promise((resolve, reject) => {
    if (!file || !ALLOWED_TYPES.has(file.type)) {
      reject(new Error('Please select a JPEG, PNG, or WebP image.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be loaded as an image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        const base64Len = (dataUrl.split(',')[1] || '').length;
        const approxBytes = Math.floor((base64Len * 3) / 4);
        if (approxBytes > MAX_DECODED_BYTES) {
          reject(new Error('Image is still too large after compression. Please use a smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

/**
 * Reusable 1–4 photo uploader with rear-camera capture, gallery upload,
 * client-side JPEG compression (1280px, q=0.82), and plant-part tags.
 */
export default function MultiPhotoUploader({
  photos = [],
  onChange,
  maxPhotos = 4,
  defaultPart = 'flower',
  singleLabel = ''
}) {
  const { t } = useI18n();
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setErr('');
    const remaining = maxPhotos - photos.length;
    if (remaining <= 0) {
      setErr(t('flowerIntel.maxPhotosErr', `You can upload up to ${maxPhotos} photos.`));
      return;
    }

    setBusy(true);
    try {
      const next = [...photos];
      for (const file of files.slice(0, remaining)) {
        const dataUrl = await compressImageFileToJpegDataUrl(file);
        next.push({ part: defaultPart, dataUrl });
      }
      onChange(next);
    } catch (e) {
      setErr(e.message || t('flowerIntel.photoReadErr', 'Unable to process selected photo.'));
    } finally {
      setBusy(false);
      if (galleryRef.current) galleryRef.current.value = '';
      if (cameraRef.current) cameraRef.current.value = '';
    }
  };

  const updatePart = (idx, part) => {
    const next = photos.map((p, i) => (i === idx ? { ...p, part } : p));
    onChange(next);
  };

  const removePhoto = (idx) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  return (
    <div className="flex flex-col gap-3 w-full min-w-0">
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          ref={cameraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          aria-label={t('flowerIntel.takePhoto', 'Take Photo')}
          data-testid="plant-camera-input"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={maxPhotos > 1}
          aria-label={singleLabel || t('flowerIntel.uploadPhotos', 'Upload Photos')}
          data-testid="plant-gallery-input"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <button
          type="button"
          disabled={busy || photos.length >= maxPhotos}
          onClick={() => cameraRef.current?.click()}
          className="px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold inline-flex items-center gap-2 min-h-[44px] cursor-pointer disabled:opacity-50"
        >
          <Camera className="w-4 h-4" />
          <span>{t('flowerIntel.takePhoto', 'Take Photo')}</span>
        </button>

        <button
          type="button"
          disabled={busy || photos.length >= maxPhotos}
          onClick={() => galleryRef.current?.click()}
          className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#E8F5E9] text-[#1B4332] border border-[#C8E6C9] text-xs font-extrabold inline-flex items-center gap-2 min-h-[44px] cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          <span>{singleLabel || t('flowerIntel.uploadPhotos', 'Upload Photos')}</span>
        </button>

        <span className="text-[11px] font-bold text-[#5F6F52] ml-auto">
          {photos.length} / {maxPhotos} {t('flowerIntel.photosLabel', 'photos')}
        </span>
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {photos.length === 0 ? (
        <div className="border-2 border-dashed border-[#C8E6C9] bg-[#F8FFF5] rounded-2xl p-6 text-center flex flex-col items-center gap-2">
          <ImagePlus className="w-7 h-7 text-[#2E7D32]/70" />
          <p className="text-xs font-bold text-[#1B4332]">
            {t('flowerIntel.photoHint', 'Add clear daylight photos of the flower, leaf, or whole plant.')}
          </p>
          <p className="text-[11px] text-[#5F6F52]">
            {t('flowerIntel.photoFormats', 'JPEG, PNG or WebP — auto-compressed on your device for faster uploads.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {photos.map((photo, idx) => (
            <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-2 flex flex-col gap-2 shadow-sm">
              <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
                <img
                  src={photo.dataUrl}
                  alt={`Plant ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  aria-label={t('common.remove', 'Remove')}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600/90 hover:bg-red-700 text-white flex items-center justify-center shadow cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {maxPhotos > 1 && (
                <select
                  aria-label={t('flowerIntel.plantPartLabel', 'Plant Part')}
                  value={photo.part || 'flower'}
                  onChange={(e) => updatePart(idx, e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-[11px] font-bold text-[#1B4332]"
                >
                  {PART_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {t(opt.labelKey, opt.fallback)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
