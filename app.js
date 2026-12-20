(() => {
  const VIEWS = ['home', 'projects', 'experience', 'about'];

  const PROJECTS = [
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

  const EXPERIENCE = [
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

  let currentView = 'home';
  let activeProjectIndex = 0;
  let activeExperienceIndex = 0;
  let activeSlideIndex = 0;

  const projectListEl = document.getElementById('project-list');
  const projectDetailEl = document.getElementById('project-detail');
  const projectPreviewEl = document.getElementById('project-preview');
  const projectDateEl = document.getElementById('project-date');
  const projectBriefingEl = document.getElementById('project-briefing');
  const projectPreviewBoxEl = document.getElementById('project-preview-box');
  const projectSiteLinkEl = document.getElementById('project-site-link');

  const experienceListEl = document.getElementById('experience-list');
  const experienceDateEl = document.getElementById('experience-date');
  const experienceBriefingEl = document.getElementById('experience-briefing');
  const experienceSlidesEl = document.getElementById('experience-slides');
  const experienceDotsEl = document.getElementById('experience-dots');

  function showView(viewName, updateHash = true) {
    if (!VIEWS.includes(viewName)) viewName = 'home';
    const prevEl = document.querySelector('.view.is-active');
    const nextEl = document.querySelector(`.view[data-view="${viewName}"]`);
    if (!nextEl) return;

    currentView = viewName;
    document.body.dataset.view = viewName;
    window.dispatchEvent(new CustomEvent('rakai:viewchange', { detail: viewName }));
    if (updateHash) {
      history.replaceState(null, '', `#${viewName}`);
    }

    if (prevEl && prevEl !== nextEl) {
      prevEl.classList.remove('is-visible', 'is-active');
    }

    nextEl.classList.add('is-active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        nextEl.classList.add('is-visible');
      });
    });
  }

  function renderProjectList() {
    projectListEl.innerHTML = '';
    PROJECTS.forEach((proj, idx) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', idx === activeProjectIndex ? 'true' : 'false');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'item-btn' + (idx === activeProjectIndex ? ' is-selected' : '');
      btn.textContent = proj.title;

      btn.addEventListener('click', () => {
        activeProjectIndex = idx;
        updateProjectSelection();
      });

      btn.addEventListener('pointerenter', () => {
        renderProjectContent(idx);
      });

      btn.addEventListener('pointerleave', () => {
        renderProjectContent(activeProjectIndex);
      });

      li.appendChild(btn);
      projectListEl.appendChild(li);
    });
  }

  function renderProjectContent(idx) {
    const proj = PROJECTS[idx];
    if (!proj) return;

    projectDateEl.textContent = proj.date;
    projectBriefingEl.textContent = proj.briefing;

    projectPreviewBoxEl.innerHTML = '';
    if (proj.image) {
      const img = document.createElement('img');
      img.src = proj.image;
      img.alt = proj.title;
      projectPreviewBoxEl.appendChild(img);
    }

    if (proj.url) {
      projectSiteLinkEl.href = proj.url;
      projectSiteLinkEl.setAttribute('target', '_blank');
      projectSiteLinkEl.setAttribute('rel', 'noopener noreferrer');
    } else {
      projectSiteLinkEl.href = '#projects';
      projectSiteLinkEl.removeAttribute('target');
      projectSiteLinkEl.removeAttribute('rel');
    }
  }

  function updateProjectSelection() {
    const buttons = projectListEl.querySelectorAll('.item-btn');
    const items = projectListEl.querySelectorAll('li');
    buttons.forEach((btn, idx) => {
      const selected = idx === activeProjectIndex;
      btn.classList.toggle('is-selected', selected);
      items[idx].setAttribute('aria-selected', selected ? 'true' : 'false');
    });

    projectDetailEl.classList.add('is-swapping');
    projectPreviewEl.classList.add('is-swapping');
    setTimeout(() => {
      renderProjectContent(activeProjectIndex);
      projectDetailEl.classList.remove('is-swapping');
      projectPreviewEl.classList.remove('is-swapping');
    }, 80);
  }

  function renderExperienceList() {
    experienceListEl.innerHTML = '';
    EXPERIENCE.forEach((exp, idx) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', idx === activeExperienceIndex ? 'true' : 'false');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'item-btn' + (idx === activeExperienceIndex ? ' is-selected' : '');
      btn.textContent = exp.title;

      btn.addEventListener('click', () => {
        activeExperienceIndex = idx;
        activeSlideIndex = 0;
        renderExperienceContent();
      });

      li.appendChild(btn);
      experienceListEl.appendChild(li);
    });
  }

  function renderExperienceContent() {
    const exp = EXPERIENCE[activeExperienceIndex];
    if (!exp) return;

    experienceDateEl.textContent = exp.date;
    experienceBriefingEl.textContent = exp.briefing;

    experienceSlidesEl.innerHTML = '';
    experienceDotsEl.innerHTML = '';

    exp.slides.forEach((slide, idx) => {
      const slideEl = document.createElement('div');
      slideEl.className =
        `carousel-slide carousel-slide--${(idx % 3) + 1}` +
        (idx === activeSlideIndex ? ' is-active' : '');
      slideEl.setAttribute('role', 'tabpanel');
      slideEl.setAttribute('aria-label', slide.alt);

      if (slide.image) {
        const img = document.createElement('img');
        img.src = slide.image;
        img.alt = slide.alt;
        slideEl.appendChild(img);
      }
      experienceSlidesEl.appendChild(slideEl);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-selected', idx === activeSlideIndex ? 'true' : 'false');
      dot.setAttribute('aria-label', `Slide ${idx + 1}`);
      dot.addEventListener('click', () => setExperienceSlide(idx));
      experienceDotsEl.appendChild(dot);
    });
  }

  function setExperienceSlide(nextIdx) {
    const exp = EXPERIENCE[activeExperienceIndex];
    if (!exp) return;
    const total = exp.slides.length;
    activeSlideIndex = ((nextIdx % total) + total) % total;

    experienceSlidesEl.querySelectorAll('.carousel-slide').forEach((el, idx) => {
      el.classList.toggle('is-active', idx === activeSlideIndex);
    });
    experienceDotsEl.querySelectorAll('.carousel-dot').forEach((dot, idx) => {
      dot.setAttribute('aria-selected', idx === activeSlideIndex ? 'true' : 'false');
    });
  }

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      showView(el.getAttribute('data-nav'));
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && currentView !== 'home') {
      showView('home');
    } else if (currentView === 'experience' && e.key === 'ArrowRight') {
      setExperienceSlide(activeSlideIndex + 1);
    } else if (currentView === 'experience' && e.key === 'ArrowLeft') {
      setExperienceSlide(activeSlideIndex - 1);
    }
  });

  function syncFromHash() {
    const hash = window.location.hash.replace('#', '');
    showView(VIEWS.includes(hash) ? hash : 'home', false);
  }

  window.addEventListener('hashchange', syncFromHash);

  renderProjectList();
  renderProjectContent(activeProjectIndex);
  renderExperienceList();
  renderExperienceContent();
  syncFromHash();
})();
