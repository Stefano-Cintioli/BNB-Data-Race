// After a portrait-only first visit, the offline worker can supply that image
// in place of grid.webp. Align its skyline, billboards and car with the wide art.
export function wideArtwork(image: HTMLImageElement) {
  if (image.naturalWidth >= image.naturalHeight) return image
  const canvas = document.createElement('canvas')
  canvas.width = 1672
  canvas.height = 941
  canvas.getContext('2d')!.drawImage(image, 0, 565, 941, 765, 0, 0, canvas.width, canvas.height)
  return canvas
}
