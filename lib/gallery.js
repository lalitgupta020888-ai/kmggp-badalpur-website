/**
 * Single source of truth for campus photographs.
 *
 * Photographs are grouped into albums. The gallery page lists the albums, each
 * album has its own page, and the home page's gallery band reads the flattened
 * list — so a photograph added to an album once appears everywhere.
 *
 * Every `src` must be a file that actually exists in `public/images/` — a
 * missing file renders as an empty tile rather than an error, which is easy to
 * ship without noticing.
 *
 * To add photographs: drop the files in `public/images/`, then add an entry to
 * the album's `photos` array. To add an album, copy one of the blocks below and
 * give it a new `slug`; the listing page and its route follow automatically.
 */
export const GALLERY_ALBUMS = [
  {
    slug: 'campus',
    title: 'Campus',
    icon: 'bi-buildings-fill',
    description:
      'The main entrance, the academic block and the grounds of the Badalpur campus.',
    photos: [
      { src: '/images/campus.png', caption: 'The Main Entrance' },
      { src: '/images/slider1.png', caption: 'The Academic Block' },
    ],
  },
  {
    slug: 'tablet-distribution',
    title: 'Tablet Distribution',
    icon: 'bi-tablet-fill',
    description:
      'The Tablet Distribution ceremony under the Government of Uttar Pradesh scheme, held at the Badalpur campus on 09 December 2026: lamp lighting, the welcome of the Chief Guest, Mr. Shrichand Sharma Ji, and tablets handed to students.',
    photos: [
      { src: '/images/tablet-distribution/tablet-handover-stage.jpg', caption: 'Tablets Handed Over on Stage by Chief Guest Mr. Shrichand Sharma Ji' },
      { src: '/images/tablet-distribution/tablet-to-student.jpg', caption: 'A Student Receives Her Tablet from Mr. Shrichand Sharma Ji' },
      { src: '/images/tablet-distribution/tablet-to-student-2.jpg', caption: 'Mr. Shrichand Sharma Ji Distributes Tablets to Students' },
      { src: '/images/tablet-distribution/ceremony-stage.jpg', caption: 'Chief Guest Mr. Shrichand Sharma Ji Addresses the Ceremony' },
      { src: '/images/tablet-distribution/group-photo-stage.jpg', caption: 'Faculty and Staff with Chief Guest Mr. Shrichand Sharma Ji' },
      { src: '/images/tablet-distribution/chief-guest-address.jpg', caption: 'Mr. Shrichand Sharma Ji Speaks from the Podium' },
      { src: '/images/tablet-distribution/lamp-lighting-saraswati.jpg', caption: 'Lamp Lighting before Maa Saraswati with Mr. Shrichand Sharma Ji' },
      { src: '/images/tablet-distribution/lamp-lighting.jpg', caption: 'Mr. Shrichand Sharma Ji Lights the Ceremonial Lamp' },
      { src: '/images/tablet-distribution/tilak-welcome.jpg', caption: 'Students Welcome Mr. Shrichand Sharma Ji with Tilak' },
      { src: '/images/tablet-distribution/chief-guest-welcome.jpg', caption: 'Welcoming Chief Guest Mr. Shrichand Sharma Ji in the Hall' },
      { src: '/images/tablet-distribution/students-audience.jpg', caption: 'Students and Staff at the Ceremony' },
      { src: '/images/tablet-distribution/rangoli.jpg', caption: 'Tablet Distribution Ceremony Rangoli' },
    ],
  },
  {
    slug: 'har-ghar-tiranga',
    title: 'Har Ghar Tiranga',
    icon: 'bi-flag-fill',
    description:
      'Independence Day at the Badalpur campus — the tricolour display board, the rangoli and the flag hoisting on 15 August 2026.',
    // An album may also carry one film. It leads the album page and is what the
    // site's welcome popup plays; `poster` is the still shown before it starts.
    video: {
      src: '/images/har-ghar-tiranga/college-kmggp.mp4',
      poster: '/images/har-ghar-tiranga/rangoli-display.jpg',
      caption: 'Har Ghar Tiranga at KMGGP Badalpur',
    },
    photos: [
      { src: '/images/har-ghar-tiranga/rangoli-display.jpg', caption: 'Tricolour Display Board and Rangoli' },
      { src: '/images/har-ghar-tiranga/staff-group-corridor.jpg', caption: 'Faculty and Staff at the Display Board' },
      { src: '/images/har-ghar-tiranga/staff-group-wide.jpg', caption: 'The Independence Day Gathering' },
      { src: '/images/har-ghar-tiranga/flag-hoisting-courtyard.jpg', caption: 'After the Flag Hoisting in the Courtyard' },
    ],
  },
  {
    slug: 'laboratories',
    title: 'Laboratories',
    icon: 'bi-cpu-fill',
    description: 'Computing, electronics and networking laboratories used across every branch.',
    photos: [{ src: '/images/slider2.png', caption: 'Advanced Computing Laboratory' }],
  },
  {
    slug: 'library',
    title: 'Library',
    icon: 'bi-book-half',
    description: 'The reading hall, book stacks and the reference section.',
    photos: [{ src: '/images/slider3.png', caption: 'The Institute Library' }],
  },
];

export function getAlbum(slug) {
  return GALLERY_ALBUMS.find((album) => album.slug === slug) || null;
}

/** The album whose film the welcome popup plays, or null when none carries one. */
export const FEATURED_VIDEO_ALBUM = GALLERY_ALBUMS.find((album) => album.video) || null;

/** The first photograph of an album stands as its cover. */
export const albumCover = (album) => album.photos[0]?.src;

/**
 * Every photograph, flattened, each carrying its album title as its tag. The
 * home page band and any other whole-gallery view read this.
 */
export const GALLERY_IMAGES = GALLERY_ALBUMS.flatMap((album) =>
  album.photos.map((photo) => ({ ...photo, tag: album.title, album: album.slug }))
);
