import React, { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from '@heroicons/react/24/outline';

function ItemGallery({ images = [], title = '' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const mainImages = images.length > 0 ? images : [];
  const activeImage = mainImages[activeIndex];

  const goToPrev = () => setActiveIndex((prev) => (prev > 0 ? prev - 1 : mainImages.length - 1));
  const goToNext = () => setActiveIndex((prev) => (prev < mainImages.length - 1 ? prev + 1 : 0));

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') goToPrev();
    if (e.key === 'ArrowRight') goToNext();
    if (e.key === 'Escape') setLightboxOpen(false);
  };

  if (mainImages.length === 0) {
    return (
      <div className="aspect-video bg-gray-100 rounded-xl flex items-center justify-center text-gray-400 text-6xl">
        📦
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Main image */}
      <div className="relative aspect-video bg-gray-100 rounded-xl overflow-hidden group">
        <img
          src={activeImage.url}
          alt={`${title} - view ${activeIndex + 1}`}
          className="w-full h-full object-cover cursor-pointer"
          onClick={() => setLightboxOpen(true)}
          loading="eager"
        />

        {mainImages.length > 1 && (
          <>
            <button
              onClick={goToPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 text-white p-1.5 rounded-full hover:bg-black/60 transition-colors opacity-0 group-hover:opacity-100"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <button
              onClick={goToNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 text-white p-1.5 rounded-full hover:bg-black/60 transition-colors opacity-0 group-hover:opacity-100"
            >
              <ChevronRightIcon className="w-5 h-5" />
            </button>
            <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
              {activeIndex + 1} / {mainImages.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {mainImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {mainImages.map((img, index) => (
            <button
              key={img.publicId || index}
              onClick={() => setActiveIndex(index)}
              className={`flex-shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                index === activeIndex ? 'border-indigo-500' : 'border-transparent hover:border-gray-300'
              }`}
            >
              <img
                src={img.url}
                alt={`Thumbnail ${index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxOpen(false)}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="dialog"
          aria-label="Image lightbox"
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setLightboxOpen(false)}
          >
            <XMarkIcon className="w-8 h-8" />
          </button>

          {mainImages.length > 1 && (
            <>
              <button
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300"
                onClick={(e) => { e.stopPropagation(); goToPrev(); }}
              >
                <ChevronLeftIcon className="w-10 h-10" />
              </button>
              <button
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300"
                onClick={(e) => { e.stopPropagation(); goToNext(); }}
              >
                <ChevronRightIcon className="w-10 h-10" />
              </button>
            </>
          )}

          <img
            src={activeImage.url}
            alt={`${title} - enlarged view`}
            className="max-w-[90vw] max-h-[90vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

export default ItemGallery;
