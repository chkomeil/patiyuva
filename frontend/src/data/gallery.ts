import type { Animal } from '../types'

export function galleryPhotos(id: string, name: string) {
  return ['otururken', 'ayakta', 'dinlenirken'].map((pose, index) => ({
    url: `/assets/animals/${id}-${index + 1}.jpg`,
    alt: `${name} ${pose}`,
    thumb_alt: `${name} ${pose}`,
  }))
}

// Older databases reuse Poyraz's two extra photos across all seven listings.
const originalIds = new Set(['poyraz', 'tarcin', 'mavis', 'lokum', 'zeytin', 'boncuk', 'pamuk'])
const sharedExtras = new Set(['/assets/poyraz-yuruyus.png', '/assets/poyraz-dinlenme.png'])

export function resolveGallery({ id, name, photos }: Animal) {
  if (!originalIds.has(id)) return photos
  const cover = `/assets/${id}.png`
  if (photos[0]?.url === cover && photos.slice(1).every(p => sharedExtras.has(p.url))) {
    return galleryPhotos(id, name)
  }
  return photos.filter(p => !sharedExtras.has(p.url))
}
