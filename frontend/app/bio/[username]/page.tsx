import api from '@/lib/api';
import { notFound } from 'next/navigation';
import BioClient from '@/components/BioClient';

async function getProfile(username: string) {
  try {
    const res = await api.get(`/profile/${username}/`);
    return res.data;
  } catch (error) {
    return null;
  }
}

export default async function BioPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getProfile(username);

  if (!profile) {
    notFound();
  }

  return <BioClient profile={profile} />;
}
