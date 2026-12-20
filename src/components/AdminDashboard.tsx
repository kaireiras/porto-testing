'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import type {
  ExperienceItem,
  ExperienceSlide,
  PortfolioContent,
  ProjectItem,
} from '@/data/portfolio';

type AdminTab = 'profile' | 'projects' | 'experience';

interface StatusMessage {
  kind: 'ok' | 'err' | 'info';
  text: string;
}

interface AdminDashboardProps {
  initialConfigured: boolean;
  initialAuthenticated: boolean;
  initialContent: PortfolioContent | null;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}`;
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export default function AdminDashboard({
  initialConfigured,
  initialAuthenticated,
  initialContent,
}: AdminDashboardProps) {
  const configured = initialConfigured;
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [content, setContent] = useState<PortfolioContent | null>(initialContent);
  const [activeTab, setActiveTab] = useState<AdminTab>('profile');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const fetchContent = async () => {
    const res = await fetch('/api/content', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error('Gagal memuat konten.');
    }
    const data = (await res.json()) as PortfolioContent;
    setContent(data);
    setDirty(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setStatus(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({ kind: 'err', text: data.error || 'Login gagal.' });
        return;
      }
      setPassword('');
      await fetchContent();
      setAuthenticated(true);
    } catch {
      setStatus({ kind: 'err', text: 'Terjadi kesalahan koneksi.' });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setContent(null);
    setDirty(false);
    setStatus(null);
  };

  const updateContent = (updater: (prev: PortfolioContent) => PortfolioContent) => {
    setContent((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
    setStatus(null);
  };

  const saveContentPayload = async (payload: PortfolioContent, successText: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        content?: PortfolioContent;
      };
      if (!res.ok) {
        if (res.status === 401) {
          setAuthenticated(false);
          setStatus({ kind: 'err', text: 'Sesi berakhir. Silakan login kembali.' });
          return false;
        }
        setStatus({ kind: 'err', text: data.error || 'Gagal menyimpan konten.' });
        return false;
      }
      if (data.content) setContent(data.content);
      setDirty(false);
      setStatus({ kind: 'ok', text: successText });
      return true;
    } catch {
      setStatus({ kind: 'err', text: 'Gagal terhubung ke server.' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!content) return;
    setStatus(null);
    await saveContentPayload(
      content,
      'Perubahan berhasil disimpan ke src/data/content.json.'
    );
  };

  const handleUploadImage = async (
    file: File,
    uploadKey: string,
    applyUrl: (prev: PortfolioContent, url: string) => PortfolioContent
  ) => {
    setUploadingKey(uploadKey);
    setStatus(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setStatus({ kind: 'err', text: data.error || 'Upload gambar gagal.' });
        return;
      }
      if (!content) return;
      const nextContent = applyUrl(content, data.url);
      setContent(nextContent);
      setDirty(true);
      await saveContentPayload(
        nextContent,
        `Gambar diupload & langsung disimpan: ${data.url}`
      );
    } catch {
      setStatus({ kind: 'err', text: 'Gagal mengupload gambar.' });
    } finally {
      setUploadingKey(null);
    }
  };

  const handleExportJson = () => {
    if (!content) return;
    const blob = new Blob([`${JSON.stringify(content, null, 2)}\n`], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'content.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ kind: 'info', text: 'File content.json berhasil di-export.' });
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortfolioContent;
      if (!parsed.profile || !Array.isArray(parsed.projects) || !Array.isArray(parsed.experience)) {
        setStatus({ kind: 'err', text: 'Struktur JSON tidak valid.' });
        return;
      }
      setContent(parsed);
      setDirty(true);
      setStatus({
        kind: 'info',
        text: 'JSON berhasil di-import. Klik Save Changes untuk menyimpan.',
      });
    } catch {
      setStatus({ kind: 'err', text: 'Gagal membaca file JSON.' });
    }
  };

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    updateContent((prev) => ({
      ...prev,
      projects: prev.projects.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  };

  const addProject = () => {
    updateContent((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: makeId('project'),
          title: 'New Project',
          date: '2026',
          briefing: '',
          techStack: '',
          previewType: 'image',
          image: '',
          url: '',
        },
      ],
    }));
  };

  const updateExperience = (idx: number, patch: Partial<ExperienceItem>) => {
    updateContent((prev) => ({
      ...prev,
      experience: prev.experience.map((e, i) => (i === idx ? { ...e, ...patch } : e)),
    }));
  };

  const updateSlide = (expIdx: number, slideIdx: number, patch: Partial<ExperienceSlide>) => {
    updateContent((prev) => ({
      ...prev,
      experience: prev.experience.map((e, i) =>
        i === expIdx
          ? {
              ...e,
              slides: e.slides.map((s, si) => (si === slideIdx ? { ...s, ...patch } : s)),
            }
          : e
      ),
    }));
  };

  const addExperience = () => {
    updateContent((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          id: makeId('exp'),
          title: 'New Experience',
          date: '2026',
          briefing: '',
          slides: [{ image: '', alt: 'Slide 1' }],
        },
      ],
    }));
  };

  if (!authenticated) {
    return (
      <div className="admin-login-wrap">
        <form className="admin-login-card" onSubmit={handleLogin}>
          <div>
            <h1 className="admin-brand">Portfolio CMS</h1>
          </div>
          <p className="admin-sub">
            {configured
              ? 'Masuk dengan username dan password admin untuk mengedit konten portofolio.'
              : 'Akun admin belum di-seed. Jalankan seeder terlebih dahulu dari terminal.'}
          </p>

          {!configured && (
            <p className="admin-hint">
              Jalankan <span className="admin-code">npm run seed:admin</span> di terminal untuk
              membuat akun admin di <span className="admin-code">src/data/admin.json</span>.
            </p>
          )}

          <label className="admin-field">
            <span className="admin-label">Username</span>
            <input
              type="text"
              className="admin-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              autoComplete="username"
              disabled={!configured || authLoading}
              required
            />
          </label>

          <label className="admin-field">
            <span className="admin-label">Password</span>
            <input
              type="password"
              className="admin-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
              disabled={!configured || authLoading}
              required
            />
          </label>

          {status && (
            <div className={`admin-status admin-status--${status.kind}`} style={{ margin: 0 }}>
              {status.text}
            </div>
          )}

          <div className="admin-card-actions">
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={!configured || authLoading}
            >
              {authLoading ? 'Checking...' : 'Login'}
            </button>
            <Link href="/" className="admin-btn">
              Back to site
            </Link>
          </div>
        </form>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <p className="admin-sub">Memuat konten...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <h1 className="admin-brand">Portfolio CMS</h1>
          {dirty && <span className="admin-hint">Unsaved changes</span>}
        </div>

        <div className="admin-topbar-actions">
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" className="admin-btn" onClick={handleExportJson}>
            Export JSON
          </button>
          <button
            type="button"
            className="admin-btn"
            onClick={() => importInputRef.current?.click()}
          >
            Import JSON
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportJson(file);
              e.target.value = '';
            }}
          />
          <Link href="/" className="admin-btn">
            View Site
          </Link>
          <button type="button" className="admin-btn admin-btn--danger" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {status && (
        <div className={`admin-status admin-status--${status.kind}`} role="status">
          {status.text}
        </div>
      )}

      <nav className="admin-tabs" aria-label="CMS sections">
        <button
          type="button"
          className={`admin-tab${activeTab === 'profile' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          Profile &amp; About
        </button>
        <button
          type="button"
          className={`admin-tab${activeTab === 'projects' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('projects')}
        >
          Projects ({content.projects.length})
        </button>
        <button
          type="button"
          className={`admin-tab${activeTab === 'experience' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('experience')}
        >
          Experience ({content.experience.length})
        </button>
      </nav>

      <main className="admin-main">
        {activeTab === 'profile' && (
          <section className="admin-card">
            <h2 className="admin-card-title">Landing &amp; About</h2>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span className="admin-label">Title</span>
                <input
                  className="admin-input"
                  value={content.profile.title}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, title: e.target.value },
                    }))
                  }
                />
              </label>

              <label className="admin-field">
                <span className="admin-label">Subtitle</span>
                <input
                  className="admin-input"
                  value={content.profile.subtitle}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, subtitle: e.target.value },
                    }))
                  }
                />
              </label>
            </div>

            <label className="admin-field">
              <span className="admin-label">About Heading</span>
              <input
                className="admin-input"
                value={content.profile.aboutHeading}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, aboutHeading: e.target.value },
                  }))
                }
              />
            </label>

            <label className="admin-field">
              <span className="admin-label">About Bio</span>
              <textarea
                className="admin-textarea"
                rows={5}
                value={content.profile.aboutText}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, aboutText: e.target.value },
                  }))
                }
              />
            </label>

            <div className="admin-grid-2">
              <label className="admin-field">
                <span className="admin-label">Email</span>
                <input
                  type="email"
                  className="admin-input"
                  value={content.profile.email ?? ''}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, email: e.target.value },
                    }))
                  }
                  placeholder="nama@email.com"
                />
              </label>

              <label className="admin-field">
                <span className="admin-label">LinkedIn URL</span>
                <input
                  className="admin-input"
                  value={content.profile.linkedinUrl ?? ''}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, linkedinUrl: e.target.value },
                    }))
                  }
                  placeholder="https://www.linkedin.com/in/..."
                />
              </label>
            </div>

            <label className="admin-field">
              <span className="admin-label">GitHub URL</span>
              <input
                className="admin-input"
                value={content.profile.githubUrl ?? ''}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, githubUrl: e.target.value },
                  }))
                }
                placeholder="https://github.com/..."
              />
            </label>

            <div className="admin-field">
              <span className="admin-label">CV (PDF Upload atau URL)</span>
              <div className="admin-upload-row">
                <input
                  className="admin-input"
                  value={content.profile.cvUrl ?? ''}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, cvUrl: e.target.value },
                    }))
                  }
                  placeholder="/uploads/cv.pdf atau https://..."
                />
                <label className="admin-btn admin-file-label">
                  {uploadingKey === 'profile-cv' ? 'Uploading...' : 'Upload PDF'}
                  <input
                    type="file"
                    accept="application/pdf"
                    className="admin-file-input"
                    disabled={uploadingKey === 'profile-cv'}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleUploadImage(file, 'profile-cv', (prev, url) => ({
                          ...prev,
                          profile: { ...prev.profile, cvUrl: url },
                        }));
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {content.profile.cvUrl && (
                <span className="admin-hint">
                  CV aktif:{' '}
                  <a
                    href={content.profile.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#00FFFF' }}
                  >
                    {content.profile.cvUrl}
                  </a>
                </span>
              )}
            </div>
          </section>
        )}

        {activeTab === 'projects' && (
          <>
            <div className="admin-card-header">
              <h2 className="admin-card-title">Projects</h2>
              <button type="button" className="admin-btn admin-btn--primary" onClick={addProject}>
                + Add Project
              </button>
            </div>

            {content.projects.map((proj, idx) => {
              const uploadKey = `proj-${proj.id}`;
              return (
                <section className="admin-card" key={proj.id}>
                  <div className="admin-card-header">
                    <h3 className="admin-card-title">{proj.title || `Project #${idx + 1}`}</h3>
                    <div className="admin-card-actions">
                      <button
                        type="button"
                        className="admin-btn admin-btn--small"
                        disabled={idx === 0}
                        onClick={() =>
                          updateContent((prev) => ({
                            ...prev,
                            projects: moveItem(prev.projects, idx, idx - 1),
                          }))
                        }
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--small"
                        disabled={idx === content.projects.length - 1}
                        onClick={() =>
                          updateContent((prev) => ({
                            ...prev,
                            projects: moveItem(prev.projects, idx, idx + 1),
                          }))
                        }
                      >
                        Down
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--small admin-btn--danger"
                        onClick={() =>
                          updateContent((prev) => ({
                            ...prev,
                            projects: prev.projects.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span className="admin-label">Title</span>
                      <input
                        className="admin-input"
                        value={proj.title}
                        onChange={(e) => updateProject(idx, { title: e.target.value })}
                      />
                    </label>

                    <label className="admin-field">
                      <span className="admin-label">Date</span>
                      <input
                        className="admin-input"
                        value={proj.date}
                        onChange={(e) => updateProject(idx, { date: e.target.value })}
                        placeholder="2024–2025"
                      />
                    </label>
                  </div>

                  <label className="admin-field">
                    <span className="admin-label">Briefing</span>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={proj.briefing}
                      onChange={(e) => updateProject(idx, { briefing: e.target.value })}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Tech Stack</span>
                    <input
                      className="admin-input"
                      value={proj.techStack ?? ''}
                      onChange={(e) => updateProject(idx, { techStack: e.target.value })}
                      placeholder="Contoh: Laravel, PostgreSQL, Go, React"
                    />
                  </label>

                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span className="admin-label">Website URL</span>
                      <input
                        className="admin-input"
                        value={proj.url ?? ''}
                        onChange={(e) => updateProject(idx, { url: e.target.value })}
                        placeholder="https://example.com"
                      />
                    </label>

                    <label className="admin-field">
                      <span className="admin-label">Preview Type</span>
                      <select
                        className="admin-input"
                        value={proj.previewType ?? 'image'}
                        onChange={(e) =>
                          updateProject(idx, {
                            previewType: e.target.value === 'iframe' ? 'iframe' : 'image',
                          })
                        }
                      >
                        <option value="image">Image</option>
                        <option value="iframe">Website iframe</option>
                      </select>
                    </label>
                  </div>

                  <div className="admin-field">
                    <span className="admin-label">
                      {proj.previewType === 'iframe'
                        ? 'Preview URL (iframe)'
                        : 'Preview Image (URL or Upload)'}
                    </span>
                    <div className="admin-upload-row">
                      <input
                        className="admin-input"
                        value={proj.image ?? ''}
                        onChange={(e) => updateProject(idx, { image: e.target.value })}
                        placeholder={
                          proj.previewType === 'iframe'
                            ? 'https://example.com'
                            : '/uploads/project.png atau https://...'
                        }
                      />
                      {proj.previewType !== 'iframe' && (
                        <label className="admin-btn admin-file-label">
                          {uploadingKey === uploadKey ? 'Uploading...' : 'Upload Image'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="admin-file-input"
                            disabled={uploadingKey === uploadKey}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                void handleUploadImage(file, uploadKey, (prev, url) => ({
                                  ...prev,
                                  projects: prev.projects.map((p, i) =>
                                    i === idx ? { ...p, image: url } : p
                                  ),
                                }));
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>
                    {proj.previewType !== 'iframe' && (
                      <div className="admin-preview">
                        {proj.image ? <img src={proj.image} alt={proj.title} /> : 'No image'}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </>
        )}

        {activeTab === 'experience' && (
          <>
            <div className="admin-card-header">
              <h2 className="admin-card-title">Experience</h2>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={addExperience}
              >
                + Add Experience
              </button>
            </div>

            {content.experience.map((exp, idx) => (
              <section className="admin-card" key={exp.id}>
                <div className="admin-card-header">
                  <h3 className="admin-card-title">{exp.title || `Experience #${idx + 1}`}</h3>
                  <div className="admin-card-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      disabled={idx === 0}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          experience: moveItem(prev.experience, idx, idx - 1),
                        }))
                      }
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      disabled={idx === content.experience.length - 1}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          experience: moveItem(prev.experience, idx, idx + 1),
                        }))
                      }
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--danger"
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          experience: prev.experience.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="admin-grid-2">
                  <label className="admin-field">
                    <span className="admin-label">Organization / Team</span>
                    <input
                      className="admin-input"
                      value={exp.title}
                      onChange={(e) => updateExperience(idx, { title: e.target.value })}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Date</span>
                    <input
                      className="admin-input"
                      value={exp.date}
                      onChange={(e) => updateExperience(idx, { date: e.target.value })}
                      placeholder="2024–2025"
                    />
                  </label>
                </div>

                <label className="admin-field">
                  <span className="admin-label">Briefing</span>
                  <textarea
                    className="admin-textarea"
                    rows={3}
                    value={exp.briefing}
                    onChange={(e) => updateExperience(idx, { briefing: e.target.value })}
                  />
                </label>

                <div className="admin-slides">
                  <div className="admin-card-header">
                    <span className="admin-label">Carousel Slides ({exp.slides.length})</span>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() =>
                        updateExperience(idx, {
                          slides: [
                            ...exp.slides,
                            { image: '', alt: `${exp.title} photo ${exp.slides.length + 1}` },
                          ],
                        })
                      }
                    >
                      + Add Slide
                    </button>
                  </div>

                  {exp.slides.map((slide, sIdx) => {
                    const uploadKey = `exp-${exp.id}-${sIdx}`;
                    return (
                      <div className="admin-slide-row" key={`${exp.id}-slide-${sIdx}`}>
                        <div className="admin-card-header">
                          <span className="admin-label">Slide #{sIdx + 1}</span>
                          <button
                            type="button"
                            className="admin-btn admin-btn--small admin-btn--danger"
                            onClick={() =>
                              updateExperience(idx, {
                                slides: exp.slides.filter((_, i) => i !== sIdx),
                              })
                            }
                          >
                            Remove Slide
                          </button>
                        </div>

                        <label className="admin-field">
                          <span className="admin-label">Alt Text</span>
                          <input
                            className="admin-input"
                            value={slide.alt}
                            onChange={(e) => updateSlide(idx, sIdx, { alt: e.target.value })}
                          />
                        </label>

                        <div className="admin-upload-row">
                          <input
                            className="admin-input"
                            value={slide.image ?? ''}
                            onChange={(e) => updateSlide(idx, sIdx, { image: e.target.value })}
                            placeholder="/uploads/photo.jpg atau https://..."
                          />
                          <label className="admin-btn admin-btn--small admin-file-label">
                            {uploadingKey === uploadKey ? 'Uploading...' : 'Upload Image'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              className="admin-file-input"
                              disabled={uploadingKey === uploadKey}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  void handleUploadImage(file, uploadKey, (prev, url) => ({
                                    ...prev,
                                    experience: prev.experience.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            slides: item.slides.map((s, si) =>
                                              si === sIdx ? { ...s, image: url } : s
                                            ),
                                          }
                                        : item
                                    ),
                                  }));
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>

                        {slide.image && (
                          <div className="admin-preview">
                            <img src={slide.image} alt={slide.alt} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
