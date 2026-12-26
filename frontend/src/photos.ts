// Scales a picture down in the browser, so uploads stay small on slow connections.
export async function shrinkImage(file: File, size: number, { square = false } = {}) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const [sw, sh] = square ? [side, side] : [image.width, image.height];
  const scale = square ? size / side : Math.min(1, size / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.75);
}
