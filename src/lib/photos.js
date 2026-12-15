// Real venue photos, keyed by venue id. Images live in public/photos/<id>.webp
// (about 800px wide). Each entry records where the photo came from.
// A venue that is missing here has no photo: show the text-only card.
// Shape: { src, alt, credit, sourceUrl }
export const photos = {};

export const photoFor = (venueId) => photos[venueId] || null;
