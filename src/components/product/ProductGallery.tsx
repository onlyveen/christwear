"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductGallery({ images }: { images: { src: string; alt: string }[] }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];
  if (!current) return null;

  return (
    <div className="flex flex-col">
      <div className="relative aspect-[4/5] w-full border-b border-line lg:aspect-auto lg:h-[calc(100vh-3.5rem-3rem-96px)] lg:min-h-[480px]">
        <Image
          src={current.src}
          alt={current.alt}
          fill
          priority
          unoptimized={current.src.endsWith(".svg")}
          sizes="(min-width:1024px) 55vw, 100vw"
          className="object-contain p-8 lg:p-12"
        />
      </div>
      {images.length > 1 && (
        <div className="flex border-b border-line" role="group" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-pressed={i === active}
              className={`relative h-24 w-24 border-r border-line ${i === active ? "bg-black/5" : ""}`}
            >
              <Image src={img.src} alt="" fill unoptimized={img.src.endsWith(".svg")} sizes="96px" className="object-contain p-2" />
              {i === active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-ink" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
