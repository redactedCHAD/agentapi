import type { AppProps } from 'next/app';
import { ClerkProvider } from '@clerk/nextjs';
import '../styles/globals.css';

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} {...pageProps}>
      <Component {...pageProps} />
    </ClerkProvider>
  );
}
