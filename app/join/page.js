import JoinClient from './JoinClient';

export const metadata = {
  title: 'Join as a Verified Pro (0% Commission) | Carpenterwala AI Onboarding',
  description:
    'Register on Carpenterwala across 14+ home service trades—carpentry, painting, plumbing, electrical, welding, AC repair, and more. 0% commission, direct customer calls, multilingual voice setup in English, Hindi, Kannada, Tamil, Telugu, Marathi & Bengali.',
  alternates: {
    canonical: 'https://carpenterwala.com/join'
  },
  openGraph: {
    title: 'Join Carpenterwala as a Verified Service Professional',
    description:
      '0% commission platform for home service professionals across India. Register your trade in 2 minutes via voice or chat.',
    url: 'https://carpenterwala.com/join',
    siteName: 'Carpenterwala',
    locale: 'en_IN',
    type: 'website'
  }
};

export default function JoinPage() {
  return <JoinClient />;
}
