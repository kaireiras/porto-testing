'use client';

import { useCallback, useEffect, useState } from 'react';
import ShardCanvas from '@/components/ShardCanvas';
import { EXPERIENCE, PROJECTS, type ViewId } from '@/data/portfolio';

const VIEWS: ViewId[] = ['home', 'projects', 'experience', 'about'];

export default function PortfolioApp() {
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [selectedProjectIdx, setSelectedProjectIdx] = useState(0);
  const [hoveredProjectIdx, setHoveredProjectIdx] = useState<number | null>(null);
  const [selectedExperienceIdx, setSelectedExperienceIdx] = useState(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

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
        const slides = EXPERIENCE[selectedExperienceIdx]?.slides ?? [];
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
  }, [activeView, navigate, selectedExperienceIdx]);

  const displayedProject = PROJECTS[hoveredProjectIdx ?? selectedProjectIdx];
  const currentExperience = EXPERIENCE[selectedExperienceIdx];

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
            <div className="home-stack">
              <div className="identity-block">
                <h1 className="identity-title">Hi, I’m Rakai</h1>
                <p className="identity-subtitle">a software engineer</p>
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
                  {PROJECTS.map((proj, idx) => (
                    <li
                      key={proj.id}
                      role="option"
                      aria-selected={idx === selectedProjectIdx}
                    >
                      <button
                        type="button"
                        className={`item-btn${idx === selectedProjectIdx ? ' is-selected' : ''}`}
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

              <div className="col-detail">
                <div className="detail-group">
                  <div className="detail-label">date</div>
                  <div className="detail-text">{displayedProject.date}</div>
                </div>

                <div className="detail-group">
                  <div className="detail-label">briefing</div>
                  <p className="detail-text">{displayedProject.briefing}</p>
                </div>
              </div>

              <div className="col-preview">
                <div className="preview-box" aria-label={`${displayedProject.title} preview`}>
                  {displayedProject.image ? (
                    <img src={displayedProject.image} alt={displayedProject.title} />
                  ) : null}
                </div>
                <a
                  className="preview-link"
                  href={displayedProject.url || '#projects'}
                  target={displayedProject.url ? '_blank' : undefined}
                  rel={displayedProject.url ? 'noopener noreferrer' : undefined}
                >
                  click to go to the website
                </a>
              </div>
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
                  {EXPERIENCE.map((exp, idx) => (
                    <li
                      key={exp.id}
                      role="option"
                      aria-selected={idx === selectedExperienceIdx}
                    >
                      <button
                        type="button"
                        className={`item-btn${idx === selectedExperienceIdx ? ' is-selected' : ''}`}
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
                        key={slide.alt}
                        role="tabpanel"
                        aria-label={slide.alt}
                        className={`carousel-slide carousel-slide--${(idx % 3) + 1}${
                          idx === activeSlideIdx ? ' is-active' : ''
                        }`}
                      >
                        {slide.image ? (
                          <img src={slide.image} alt={slide.alt} />
                        ) : null}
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
                        key={slide.alt}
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
                <h2 className="identity-title">Hi, I’m Rakai</h2>
                <p className="identity-subtitle">a software engineer</p>
              </div>

              <div className="about-content">
                <h3 className="about-heading">About</h3>
                <p className="about-text">
                  Short bio placeholder. Replace with your background, the software
                  you enjoy building, and what you are currently working on.
                </p>
              </div>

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
