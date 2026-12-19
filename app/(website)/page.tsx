import type { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import HeroSection from '@/components/website/sections/HeroSection';
import AboutSection from '@/components/website/sections/AboutSection';
import ServicesSection from '@/components/website/sections/ServicesSection';
import PortfolioSection from '@/components/website/sections/PortfolioSection';
import TestimonialsSection from '@/components/website/sections/TestimonialsSection';
import HowItWorks from '@/components/website/sections/HowItWorks';
import Faq from '@/components/website/sections/Faq';
import CTASection from '@/components/website/sections/CTASection';
import { getHomeHero, getProjects, getSiteSettings, getTestimonials } from '@/lib/supabase/public-data';
import { pickHomeProjects, toHeroProjects } from '@/lib/home-projects';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  'use cache';
  cacheLife('minutes');
  const settings = await getSiteSettings();
  const title = settings.meta_title?.trim() || `${settings.business_name} | Jasa Website & Solusi Digital Kreatif`;
  const description = settings.meta_description?.trim() || settings.description?.trim() || 'DigiJockeys membantu bisnis, individu, dan mahasiswa melalui layanan website, desain kreatif, dan pendampingan akademik.';
  const metadata = pageMetadata({
    title,
    description,
    path: '/',
    keywords: settings.keywords.length ? settings.keywords : ['jasa pembuatan website', 'desain grafis', 'studio digital kreatif', 'DigiJockeys'],
  });

  return {
    ...metadata,
    title: { absolute: title },
    openGraph: { ...metadata.openGraph, title, siteName: settings.business_name },
    twitter: { ...metadata.twitter, title },
  };
}

export default async function HomePage() {
  const [projects, reviews, settings, hero] = await Promise.all([getProjects(), getTestimonials(), getSiteSettings(), getHomeHero()]);
  const picked = pickHomeProjects(projects, hero.projects);

  return (
    <>
      <HeroSection hero={hero} projects={toHeroProjects(picked)} whatsapp={settings.whatsapp || settings.phone_number} />
      <PortfolioSection projects={picked} />
      <ServicesSection />
      <HowItWorks />
      <TestimonialsSection reviews={reviews} />
      <AboutSection />
      <Faq />
      <CTASection />
    </>
  );
}
