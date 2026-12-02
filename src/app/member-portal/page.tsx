import { Metadata } from 'next';
import MembersPortalContent from '@/components/membership/MembersPortalContent';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';

export const metadata: Metadata = {
  title: 'Members',
  description: 'Members area: your membership and member-only content.',
};

export default function MemberPortalPage() {
  return (
    <ModernistSubpage
      kicker="Members"
      title="Members"
      lede="Your membership and member-only content."
    >
      <div className="max-w-2xl">
        <MembersPortalContent homepageDesign hidePageHeader />
      </div>
    </ModernistSubpage>
  );
}
