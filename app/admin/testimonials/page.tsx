import { redirect } from 'next/navigation';

export const instant = false;

/** Reviews and proofs are two tabs; the menu opens the first. */
export default function TestimonialsPage() {
  redirect('/admin/testimonials/reviews');
}
