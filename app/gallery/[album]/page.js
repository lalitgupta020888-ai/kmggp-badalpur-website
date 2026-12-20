import { notFound } from 'next/navigation';
import { pageMeta } from '@/lib/seo';

import AlbumView from './AlbumView';
import { getAlbum, getAlbums } from '@/lib/server/content';

export async function generateMetadata({ params }) {
  const { album: slug } = await params;
  const album = await getAlbum(slug);
  if (!album) return { title: 'Album not found' };

  return pageMeta(`/gallery/${slug}`, {
    title: album.title,
    description: album.description || `Photos from ${album.title} at Km. Mayawati Government Girls Polytechnic, Badalpur.`,
  });
}

export default async function AlbumPage({ params }) {
  const { album: slug } = await params;
  const album = await getAlbum(slug);
  if (!album) notFound();

  const albums = await getAlbums();
  const others = albums.filter((other) => other.slug !== album.slug && other.photos?.length > 0);

  return <AlbumView album={album} others={others} />;
}
