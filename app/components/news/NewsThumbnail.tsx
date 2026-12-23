"use client";

import Image from "next/image";
import { useState } from "react";

type NewsThumbnailProps = {
  imageUrl: string | null;
  className: string;
};

function Thumbnail({
  imageUrl,
  className,
}: {
  imageUrl: string;
  className: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return (
    <span
      className={className}
      aria-hidden="true"
      style={loaded ? undefined : { display: "none" }}
    >
      <Image
        src={imageUrl}
        alt=""
        width={160}
        height={160}
        sizes="(max-width: 720px) 64px, 80px"
        quality={60}
        loading="eager"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </span>
  );
}

export default function NewsThumbnail({
  imageUrl,
  className,
}: NewsThumbnailProps) {
  if (!imageUrl) return null;

  return (
    <Thumbnail
      key={imageUrl}
      imageUrl={imageUrl}
      className={className}
    />
  );
}
