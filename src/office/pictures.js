// Small enough that a few of them still make a light email.
const MOST = 420_000;

/** Turns a chosen file into a JPEG that fits an email, as a data address. */
export async function readPicture(file) {
  const address = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    const draw = (width, quality) => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round((width * image.naturalHeight) / image.naturalWidth));
      const pen = canvas.getContext("2d");
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", quality);
    };
    // Twice the size it is shown at, for sharp screens.
    let width = Math.min(1280, image.naturalWidth);
    for (let tries = 0; tries < 8; tries++) {
      for (const quality of [0.84, 0.72]) {
        const data = draw(width, quality);
        if (data.length <= MOST) return data;
      }
      width *= 0.8;
    }
  } catch {
    // Not a picture, or not one this browser can open.
  } finally {
    URL.revokeObjectURL(address);
  }
  return null;
}
