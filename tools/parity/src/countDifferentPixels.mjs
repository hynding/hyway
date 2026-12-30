/** How far apart, out of 255, a colour is before it counts: smoothed edges vary by less. */
const LEAST_DIFFERENCE = 32;

/** How many pixels of two pictures (data URLs) are plainly different; `page` is where it is seen. */
export const countDifferentPixels = (page, pictures) =>
  page.evaluate(
    async ([urls, least]) => {
      const { Image, OffscreenCanvas } = globalThis;
      const [one, other] = await Promise.all(
        urls.map(async (url) => {
          const image = new Image();
          image.src = url;
          await image.decode();
          const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (one.length !== other.length) return Infinity;
      const different = new Set();
      one.forEach((value, index) => {
        if (Math.abs(value - other[index]) > least) different.add(index >> 2);
      });
      return different.size;
    },
    [pictures, LEAST_DIFFERENCE],
  );
