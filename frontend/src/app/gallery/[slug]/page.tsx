import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { lodgePhotos } from "@/data/gallery";
import UiIcon from "@/components/lodge/UiIcon";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return lodgePhotos.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const photo = lodgePhotos.find((item) => item.slug === slug);
  return photo ? { title: `${photo.title} | Digital Executive Lodge`, description: photo.description } : {};
}

export default async function GalleryPhotoPage({ params }: Props) {
  const { slug } = await params;
  const photo = lodgePhotos.find((item) => item.slug === slug);
  if (!photo) notFound();

  return (
    <main className="gallery-detail-page">
      <header className="gallery-detail-header">
        <Link href="/" className="gallery-detail-brand">Digital Executive Lodge</Link>
        <Link href="/#booking" className="button-gold">Book your stay</Link>
      </header>
      <article className="gallery-detail-content">
        <Link href="/#gallery" className="gallery-detail-back"><UiIcon name="arrow-left" /> Back to lodge photos</Link>
        <p className="gold-kicker">A CLOSER LOOK AT THE LODGE</p>
        <h1>{photo.title}</h1>
        <p className="gallery-detail-description">{photo.description}</p>
        <div className="gallery-detail-image">
          <Image src={photo.src} alt={photo.alt} width={1600} height={1200} priority />
        </div>
        <div className="gallery-detail-actions">
          <p>Planning a visit? Get in touch and we’ll help you arrange your stay.</p>
          <Link href="/#booking" className="button-gold">Check availability</Link>
          <a href="https://wa.me/255762016489" target="_blank" rel="noreferrer" className="button-glass">Message the lodge</a>
        </div>
      </article>
    </main>
  );
}
