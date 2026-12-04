// Decoding the next figure may take longer than updating its caption.
export function setViewerImage(image: HTMLImageElement, source: string, alt: string) {
  image.alt = alt;
  if (image.getAttribute("src") === source) return;

  image.style.visibility = "hidden";
  image.src = source;
  const reveal = () => {
    if (image.getAttribute("src") === source) image.style.visibility = "";
  };
  image.decode().then(reveal, reveal);
}
