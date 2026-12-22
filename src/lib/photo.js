/* 사진 줄이기 — 휴대폰 원본(5~10MB)을 브라우저에서 줄여 올린다.
   방향(EXIF)은 바로잡고, 촬영 위치 같은 숨은 정보는 이 과정에서 사라진다. */

async function decode(file) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* 아래 방법으로 */ }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("decode")); i.src = url; });
  } finally { setTimeout(() => URL.revokeObjectURL(url), 3000); }
}
function draw(img, max, quality) {
  const w = img.width, h = img.height, r = Math.min(1, max / Math.max(w, h));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(w * r)); cv.height = Math.max(1, Math.round(h * r));
  const g = cv.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", quality));
}
export async function shrink(file) {
  const img = await decode(file);
  let full = await draw(img, 1600, 0.82);
  if (full.size > 1.7 * 1024 * 1024) full = await draw(img, 1400, 0.7);
  const thumb = await draw(img, 640, 0.76);
  if (img.close) img.close();
  return { full, thumb };
}
