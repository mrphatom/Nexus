export type WelcomeVideoPresentation =
  | { kind: "embed"; src: string }
  | { kind: "native"; src: string };

const directVideoPattern = /\.(mp4|webm|ogg|mov)(?:$|[?#])/i;

export function getWelcomeVideoPresentation(
  value: string | null | undefined
): WelcomeVideoPresentation | null {
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;
  const hostname = url.hostname.replace(/^www\./, "").toLowerCase();

  if (hostname === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }

  if (hostname === "youtube.com" || hostname === "m.youtube.com") {
    const id =
      url.searchParams.get("v") ||
      url.pathname.match(/^\/(?:embed|shorts)\/([^/?#]+)/)?.[1];
    return id ? { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }

  if (hostname === "vimeo.com" || hostname === "player.vimeo.com") {
    const id = url.pathname.match(/\/(?:video\/)?(\d+)/)?.[1];
    return id ? { kind: "embed", src: `https://player.vimeo.com/video/${id}` } : null;
  }

  return directVideoPattern.test(url.pathname) ? { kind: "native", src: url.toString() } : null;
}
