'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ShardCanvas from '@/components/ShardCanvas';
import type { PortfolioContent, ViewId } from '@/data/portfolio';

const VIEWS: ViewId[] = ['home', 'projects', 'experience', 'about'];
const DESKTOP_IFRAME_WIDTH = 1440;

function DesktopIframePreview({ src, title }: { src: string; title: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.42);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setScale(w / DESKTOP_IFRAME_WIDTH);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="preview-box" aria-label={`${title} preview`}>
      <iframe
        src={src}
        title={title}
        loading="lazy"
        sandbox="allow-scripts allow-same-origin"
        className="preview-iframe"
        style={{ transform: `scale(${scale})` }}
      />
    </div>
  );
}

export default function PortfolioApp({ content }: { content: PortfolioContent }) {
  const { profile, projects, experience } = content;

  const [activeView, setActiveView] = useState<ViewId>('home');
  const [selectedProjectIdx, setSelectedProjectIdx] = useState(0);
  const [hoveredProjectIdx, setHoveredProjectIdx] = useState<number | null>(null);
  const [selectedExperienceIdx, setSelectedExperienceIdx] = useState(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const coordRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!coordRef.current) return;
      const x = Math.max(0, Math.round(e.clientX)).toString().padStart(4, '0');
      const y = Math.max(0, Math.round(e.clientY)).toString().padStart(4, '0');
      coordRef.current.textContent = `SYS // 01  X:${x} Y:${y}`;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  const navigate = useCallback((view: ViewId, updateHash = true) => {
    setActiveView(view);
    if (updateHash && typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${view}`);
    }
  }, []);

  /* Sync initial & changing URL hash */
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.replace('#', '') as ViewId;
      setActiveView(VIEWS.includes(hash) ? hash : 'home');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  /* Keyboard shortcuts */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeView !== 'home') {
        navigate('home');
      } else if (activeView === 'experience') {
        const slides = experience[selectedExperienceIdx]?.slides ?? [];
        if (slides.length === 0) return;
        if (e.key === 'ArrowRight') {
          setActiveSlideIdx((prev) => (prev + 1) % slides.length);
        } else if (e.key === 'ArrowLeft') {
          setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, navigate, experience, selectedExperienceIdx]);

  const safeProjectIdx = Math.min(selectedProjectIdx, Math.max(0, projects.length - 1));
  const safeHoveredIdx =
    hoveredProjectIdx !== null && hoveredProjectIdx < projects.length
      ? hoveredProjectIdx
      : null;
  const displayedProject = projects[safeHoveredIdx ?? safeProjectIdx] ?? null;

  const safeExpIdx = Math.min(selectedExperienceIdx, Math.max(0, experience.length - 1));
  const currentExperience = experience[safeExpIdx] ?? null;

  return (
    <>
      <ShardCanvas activeView={activeView} />
      <div className="grain-overlay" aria-hidden="true" />
      <a className="skip" href="#main">
        Skip to content
      </a>

      <main id="main" className="canvas">
        {activeView === 'home' && (
          <section className="view view-home" aria-label="Home">
            <div ref={coordRef} className="coord-label" aria-hidden="true">
              SYS // 01  X:0000 Y:0000
            </div>
            <div className="home-stack">
              <div className="identity-block">
                <h1 className="identity-title">{profile.title}</h1>
                <p className="identity-subtitle">{profile.subtitle}</p>
              </div>

              <nav className="home-nav" aria-label="Main navigation">
                <ul className="home-menu">
                  <li>
                    <button
                      type="button"
                      className="home-menu-btn"
                      onClick={() => navigate('projects')}
                    >
                      projects
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="home-menu-btn"
                      onClick={() => navigate('experience')}
                    >
                      experience
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="home-menu-btn"
                      onClick={() => navigate('about')}
                    >
                      about
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          </section>
        )}

        {activeView === 'projects' && (
          <section className="view view-columns" aria-label="Projects">
            <div className="columns-grid">
              <div className="col-list">
                <h2 className="section-heading">projects</h2>
                <p className="section-subtitle">projects that I’ve made</p>

                <ul className="item-list" role="listbox" aria-label="Projects">
                  {projects.map((proj, idx) => (
                    <li
                      key={proj.id}
                      role="option"
                      aria-selected={idx === safeProjectIdx}
                    >
                      <button
                        type="button"
                        className={`item-btn${idx === safeProjectIdx ? ' is-selected' : ''}`}
                        onClick={() => setSelectedProjectIdx(idx)}
                        onPointerEnter={() => setHoveredProjectIdx(idx)}
                        onPointerLeave={() => setHoveredProjectIdx(null)}
                      >
                        {proj.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {displayedProject && (
                <>
                  <div className="col-detail">
                    <div className="detail-group">
                      <div className="detail-label">date</div>
                      <div className="detail-text">{displayedProject.date}</div>
                    </div>

                    <div className="detail-group">
                      <div className="detail-label">briefing</div>
                      <p className="detail-text">{displayedProject.briefing}</p>
                    </div>

                    {displayedProject.techStack && (
                      <div className="detail-group">
                        <div className="detail-label">tech stack</div>
                        <ul className="tech-list" aria-label="Tech stack">
                          {displayedProject.techStack
                            .split(',')
                            .map((item) => item.trim())
                            .filter(Boolean)
                            .map((item) => (
                              <li key={item} className="tech-tag">
                                {item}
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="col-preview">
                    {displayedProject.previewType === 'iframe' &&
                    displayedProject.image &&
                    displayedProject.image.startsWith('https://') &&
                    !displayedProject.image.includes('github.com') ? (
                      <DesktopIframePreview
                        src={displayedProject.image}
                        title={displayedProject.title}
                      />
                    ) : (
                      <div
                        className="preview-box"
                        aria-label={`${displayedProject.title} preview`}
                      >
                        {displayedProject.image &&
                        displayedProject.previewType !== 'iframe' ? (
                          <img
                            src={displayedProject.image}
                            alt={displayedProject.title}
                          />
                        ) : (
                          <span className="preview-placeholder" aria-hidden="true">
                            ?
                          </span>
                        )}
                      </div>
                    )}
                    <a
                      className="preview-link"
                      href={displayedProject.url || '#projects'}
                      target={displayedProject.url ? '_blank' : undefined}
                      rel={displayedProject.url ? 'noopener noreferrer' : undefined}
                    >
                      click to go to the website
                    </a>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              className="back-btn"
              onClick={() => navigate('home')}
            >
              go back
            </button>
          </section>
        )}

        {activeView === 'experience' && (
          <section className="view view-columns" aria-label="Experience">
            <div className="columns-grid">
              <div className="col-list">
                <h2 className="section-heading">experience</h2>
                <p className="section-subtitle">teams I’ve worked with</p>

                <ul className="item-list" role="listbox" aria-label="Experience">
                  {experience.map((exp, idx) => (
                    <li
                      key={exp.id}
                      role="option"
                      aria-selected={idx === safeExpIdx}
                    >
                      <button
                        type="button"
                        className={`item-btn${idx === safeExpIdx ? ' is-selected' : ''}`}
                        onClick={() => {
                          setSelectedExperienceIdx(idx);
                          setActiveSlideIdx(0);
                        }}
                      >
                        {exp.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {currentExperience && (
                <>
                  <div className="col-detail">
                    <div className="detail-group">
                      <div className="detail-label">date</div>
                      <div className="detail-text">{currentExperience.date}</div>
                    </div>

                    <div className="detail-group">
                      <div className="detail-label">briefing</div>
                      <p className="detail-text">{currentExperience.briefing}</p>
                    </div>
                  </div>

                  <div className="col-preview">
                    <div
                      className="preview-box"
                      aria-roledescription="carousel"
                      aria-label={`${currentExperience.title} photos`}
                    >
                      <div className="carousel-track">
                        {currentExperience.slides.map((slide, idx) => (
                          <div
                            key={`${slide.alt}-${idx}`}
                            role="tabpanel"
                            aria-label={slide.alt}
                            className={`carousel-slide carousel-slide--${(idx % 3) + 1}${
                              idx === activeSlideIdx ? ' is-active' : ''
                            }`}
                          >
                            {slide.image ? (
                              <img src={slide.image} alt={slide.alt} />
                            ) : (
                              <span className="preview-placeholder" aria-hidden="true">
                                ?
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      <div
                        className="carousel-dots"
                        role="tablist"
                        aria-label="Experience slides"
                      >
                        {currentExperience.slides.map((slide, idx) => (
                          <button
                            key={`${slide.alt}-${idx}`}
                            type="button"
                            role="tab"
                            aria-selected={idx === activeSlideIdx}
                            aria-label={`Slide ${idx + 1}`}
                            className="carousel-dot"
                            onClick={() => setActiveSlideIdx(idx)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              className="back-btn"
              onClick={() => navigate('home')}
            >
              go back
            </button>
          </section>
        )}

        {activeView === 'about' && (
          <section className="view view-about" aria-label="About">
            <div className="about-column">
              <div className="identity-block">
                <h2 className="identity-title">{profile.title}</h2>
                <p className="identity-subtitle">{profile.subtitle}</p>
              </div>

              <div className="about-content">
                <h3 className="about-heading">{profile.aboutHeading}</h3>
                <p className="about-text">{profile.aboutText}</p>
              </div>

              {(profile.email || profile.linkedinUrl || profile.githubUrl || profile.cvUrl) && (
                <div className="about-contact">
                  <h3 className="about-heading">Contact</h3>
                  <ul className="about-contact-list">
                    {profile.email && (
                      <li>
                        <a
                          className="about-contact-link"
                          href={`mailto:${profile.email}`}
                        >
                          {profile.email}
                        </a>
                      </li>
                    )}
                    {profile.linkedinUrl && (
                      <li>
                        <a
                          className="about-contact-link"
                          href={profile.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          linkedin
                        </a>
                      </li>
                    )}
                    {profile.githubUrl && (
                      <li>
                        <a
                          className="about-contact-link"
                          href={profile.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          github
                        </a>
                      </li>
                    )}
                  </ul>

                  {profile.cvUrl && (
                    <a
                      className="about-cv-link"
                      href={profile.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                    >
                      download cv
                    </a>
                  )}
                </div>
              )}

              <button
                type="button"
                className="back-btn back-btn--strong"
                onClick={() => navigate('home')}
              >
                back to menu
              </button>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
