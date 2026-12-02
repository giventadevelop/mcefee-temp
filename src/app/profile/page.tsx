import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import ProfilePageWithLoading from '@/components/ProfilePageWithLoading';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';

export default async function ProfilePage() {
  const { userId } = await auth();
  if (!userId) {
    redirect('/sign-in');
  }

  return (
    <ModernistSubpage
      kicker="Account"
      title="Profile"
      lede="Manage your account information and preferences."
    >
      <ProfilePageWithLoading initialUserId={userId} homepageDesign />
    </ModernistSubpage>
  );
}
