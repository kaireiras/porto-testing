import type { PortfolioContent } from './portfolio';
import defaultContent from './content.json';

export type {
  ViewId,
  ProfileContent,
  ProjectItem,
  ExperienceSlide,
  ExperienceItem,
  PortfolioContent,
} from './portfolio';

export const DEFAULT_CONTENT: PortfolioContent = defaultContent as PortfolioContent;
