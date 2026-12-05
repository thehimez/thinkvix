import type { Metadata } from 'next';
import './globals.css';
import './concepts.css';

export const metadata: Metadata = {
  title: 'Thinkvix AI — Teach, don’t tell',
  description: 'Learn Binary Search through a fixed practice problem and guided AI tutoring.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
