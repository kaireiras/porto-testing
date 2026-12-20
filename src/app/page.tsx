import PortfolioApp from '@/components/PortfolioApp';
import { readPortfolioContent } from '@/lib/content';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const content = await readPortfolioContent();
  return <PortfolioApp content={content} />;
}
