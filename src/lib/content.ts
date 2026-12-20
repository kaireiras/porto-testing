import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { list, put } from '@vercel/blob';
import type {
  PortfolioContent,
  ProfileContent,
  ProjectItem,
  ExperienceItem,
  ExperienceSlide,
} from '@/data/portfolio';
import { DEFAULT_CONTENT } from '@/data/defaultContent';

export const CONTENT_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'content.json');
const CONTENT_BLOB_PATHNAME = 'portfolio/content.json';

export function isBlobStorageEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function isSafeUrlOrEmpty(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateAndNormalizeContent(input: unknown): PortfolioContent {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid content payload.');
  }

  const raw = input as Record<string, unknown>;
  const rawProfile = (raw.profile ?? {}) as Record<string, unknown>;

  const email = asString(rawProfile.email).trim();
  const linkedinUrl = asString(rawProfile.linkedinUrl).trim();
  const githubUrl = asString(rawProfile.githubUrl).trim();
  const cvUrl = asString(rawProfile.cvUrl).trim();

  if (!isSafeUrlOrEmpty(linkedinUrl)) {
    throw new Error('LinkedIn URL is invalid.');
  }
  if (!isSafeUrlOrEmpty(githubUrl)) {
    throw new Error('GitHub URL is invalid.');
  }
  if (!isSafeUrlOrEmpty(cvUrl)) {
    throw new Error('CV URL is invalid.');
  }

  const profile: ProfileContent = {
    title: asString(rawProfile.title).trim() || DEFAULT_CONTENT.profile.title,
    subtitle: asString(rawProfile.subtitle).trim(),
    aboutHeading: asString(rawProfile.aboutHeading).trim() || 'About',
    aboutText: asString(rawProfile.aboutText).trim(),
    email,
    linkedinUrl,
    githubUrl,
    cvUrl,
  };

  if (!Array.isArray(raw.projects)) {
    throw new Error('Projects must be a list.');
  }

  const projects: ProjectItem[] = raw.projects.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const title = asString(obj.title).trim();
    const id = asString(obj.id).trim() || `project-${idx + 1}`;
    const image = asString(obj.image).trim();
    const url = asString(obj.url).trim();

    if (!title) {
      throw new Error(`Project #${idx + 1} is missing a title.`);
    }
    if (!isSafeUrlOrEmpty(image)) {
      throw new Error(`Project "${title}" has an invalid image URL.`);
    }
    if (!isSafeUrlOrEmpty(url)) {
      throw new Error(`Project "${title}" has an invalid website URL.`);
    }

    const previewType: 'image' | 'iframe' =
      obj.previewType === 'iframe' ? 'iframe' : 'image';

    return {
      id,
      title,
      date: asString(obj.date).trim(),
      briefing: asString(obj.briefing).trim(),
      techStack: asString(obj.techStack).trim(),
      previewType,
      image,
      url,
    };
  });

  if (!Array.isArray(raw.experience)) {
    throw new Error('Experience must be a list.');
  }

  const experience: ExperienceItem[] = raw.experience.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const title = asString(obj.title).trim();
    const id = asString(obj.id).trim() || `experience-${idx + 1}`;
    const rawSlides = Array.isArray(obj.slides) ? obj.slides : [];

    if (!title) {
      throw new Error(`Experience #${idx + 1} is missing a title.`);
    }

    const slides: ExperienceSlide[] = rawSlides.map((slide, sIdx) => {
      const sObj = (slide ?? {}) as Record<string, unknown>;
      const image = asString(sObj.image).trim();
      if (!isSafeUrlOrEmpty(image)) {
        throw new Error(`Experience "${title}" slide #${sIdx + 1} has an invalid image URL.`);
      }
      return {
        image,
        alt: asString(sObj.alt).trim() || `${title} photo ${sIdx + 1}`,
      };
    });

    return {
      id,
      title,
      date: asString(obj.date).trim(),
      briefing: asString(obj.briefing).trim(),
      slides,
    };
  });

  return { profile, projects, experience };
}

async function readLocalContent(): Promise<PortfolioContent> {
  try {
    const raw = await readFile(CONTENT_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return validateAndNormalizeContent(parsed);
  } catch {
    return DEFAULT_CONTENT;
  }
}

export async function readPortfolioContent(): Promise<PortfolioContent> {
  if (isBlobStorageEnabled()) {
    try {
      const { blobs } = await list({ prefix: CONTENT_BLOB_PATHNAME, limit: 1 });
      const blob = blobs.find((b) => b.pathname === CONTENT_BLOB_PATHNAME) ?? blobs[0];
      if (blob) {
        const res = await fetch(`${blob.url}?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const parsed = await res.json();
          return validateAndNormalizeContent(parsed);
        }
      }
    } catch {
      // Fall back to local/default content if Blob is empty or temporarily unreachable
    }
  }
  return readLocalContent();
}

export async function writePortfolioContent(content: PortfolioContent): Promise<'blob' | 'local'> {
  const payload = `${JSON.stringify(content, null, 2)}\n`;

  if (isBlobStorageEnabled()) {
    await put(CONTENT_BLOB_PATHNAME, payload, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    });
    return 'blob';
  }

  const dir = path.dirname(CONTENT_FILE_PATH);
  await mkdir(dir, { recursive: true });
  const tmpPath = `${CONTENT_FILE_PATH}.tmp`;
  await writeFile(tmpPath, payload, 'utf8');
  await rename(tmpPath, CONTENT_FILE_PATH);
  return 'local';
}
