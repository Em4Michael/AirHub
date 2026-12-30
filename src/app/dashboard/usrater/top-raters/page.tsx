import TopEarnersPage from '@/components/layout/TopEarnersPage';

export default function TopRatersPage() {
  return (
    <TopEarnersPage
      endpoint="/rater/top-raters"
      title="Top Raters"
      subtitle="US Rater weekly ranking by pay for approved hours"
    />
  );
}