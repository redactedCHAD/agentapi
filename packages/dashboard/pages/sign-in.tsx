import { SignIn } from '@clerk/nextjs';
import Head from 'next/head';

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Head>
        <title>Sign In — AgentAPI</title>
      </Head>
      <SignIn
        appearance={{
          variables: {
            colorPrimary: '#5e6ad2',
            colorBackground: '#010102',
            colorText: '#f7f8f8',
            colorInputBackground: '#0f1011',
            colorInputText: '#f7f8f8',
          },
        }}
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
      />
    </div>
  );
}
