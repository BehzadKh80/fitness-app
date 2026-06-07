import { Anchor, Group, Image } from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";

import { openExternal } from "../platform";

/** A file uploaded inline (stored as a `data:` URL) rather than an external link. */
export const isUploaded = (url: string) => url.startsWith("data:");

/** What kind of media a URL points at, or `null` if it should open externally. */
export function mediaKind(url: string): "image" | "video" | null {
  if (
    url.startsWith("data:image") ||
    /\.(png|jpe?g|gif|webp|avif|svg)(\?|#|$)/i.test(url)
  )
    return "image";
  if (
    url.startsWith("data:video") ||
    /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(url)
  )
    return "video";
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Inline preview for image/video media; a clickable external link otherwise. */
export function MediaPreview({
  url,
  large = false,
}: {
  url: string;
  large?: boolean;
}) {
  const kind = mediaKind(url);
  if (kind === "image") {
    return <Image src={url} radius="sm" fit="contain" mah={large ? 440 : 180} />;
  }
  if (kind === "video") {
    return (
      <video
        src={url}
        controls
        style={{ width: "100%", maxHeight: large ? 460 : 200, borderRadius: 8 }}
      />
    );
  }
  return (
    <Group gap={6} wrap="nowrap">
      <IconExternalLink size={14} />
      <Anchor
        href={url}
        onClick={(e) => {
          e.preventDefault();
          openExternal(url);
        }}
        size="sm"
        truncate
      >
        {url}
      </Anchor>
    </Group>
  );
}
