export type ViewId = 'home' | 'projects' | 'experience' | 'about';

export interface ProfileContent {
  title: string;
  subtitle: string;
  aboutHeading: string;
  aboutText: string;
  email?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  cvUrl?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  date: string;
  briefing: string;
  techStack?: string;
  previewType?: 'image' | 'iframe';
  image?: string;
  url?: string;
}

export interface ExperienceSlide {
  image?: string;
  alt: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  date: string;
  briefing: string;
  slides: ExperienceSlide[];
}

export interface PortfolioContent {
  profile: ProfileContent;
  projects: ProjectItem[];
  experience: ExperienceItem[];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'fanina',
    title: 'Web Profile Dokter Hewan Fanina',
    date: '2024–2025',
    briefing:
      'Briefing placeholder for Web Profile Dokter Hewan Fanina. Replace with a short summary of the website and your role.',
    image: '',
    url: '',
  },
  {
    id: 'uptime',
    title: 'Uptime',
    date: '2024–2025',
    briefing:
      'Briefing placeholder for Uptime. Replace with a short summary of what it monitors and how you built it.',
    image: '',
    url: '',
  },
  {
    id: 'cleansweep',
    title: 'CleanSweep',
    date: '2024–2025',
    briefing:
      'Briefing placeholder for CleanSweep. Replace with a short summary of the application and your contribution.',
    image: '',
    url: '',
  },
  {
    id: 'dashboards',
    title: 'Dashboards',
    date: '2024–2025',
    briefing:
      'Briefing placeholder for Dashboards. Replace with a short summary of the data views you designed and built.',
    image: '',
    url: '',
  },
];

export const EXPERIENCE: ExperienceItem[] = [
  {
    id: 'gmrt',
    title: 'Gadjah Mada Robotic Team',
    date: '2024–2025',
    briefing:
      'Briefing placeholder for Gadjah Mada Robotic Team. Replace with your sub-team, role, and what you built together.',
    slides: [
      { image: '', alt: 'Gadjah Mada Robotic Team photo 1' },
      { image: '', alt: 'Gadjah Mada Robotic Team photo 2' },
      { image: '', alt: 'Gadjah Mada Robotic Team photo 3' },
    ],
  },
];
