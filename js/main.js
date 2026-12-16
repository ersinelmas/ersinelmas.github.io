const darkSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function getStoredColorScheme() {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'light' || stored === 'dark') return stored;
    const legacy = localStorage.getItem('theme');
    if (legacy === 'light' || legacy === 'dark') {
      localStorage.setItem('color-scheme', legacy);
      localStorage.removeItem('theme');
      return legacy;
    }
  } catch {
    // Ignore storage errors when site data is blocked
  }
  return null;
}

const state = {
  lang: (() => {
    try {
      return localStorage.getItem('preferredLang') || (navigator.language?.startsWith('tr') ? 'tr' : 'en');
    } catch {
      return navigator.language?.startsWith('tr') ? 'tr' : 'en';
    }
  })(),
  colorSchemeOverride: getStoredColorScheme(),
  translations: null
};

const elements = {
  langToggle: document.getElementById('lang-toggle'),
  themeButton: document.getElementById('theme-toggle'),
  navLinks: document.getElementById('nav-links'),
  menuToggle: document.getElementById('menu-toggle'),
  year: document.getElementById('year'),
  aboutLocation: document.getElementById('about-location'),
  aboutEmail: document.getElementById('about-email'),
  aboutEmailLink: document.getElementById('about-email-link'),
  heroFocusList: document.getElementById('hero-focus-list'),
  contactLocation: document.getElementById('contact-location'),
  contactEmail: document.getElementById('contact-email'),
  skillsList: document.getElementById('skills-list'),
  experienceList: document.getElementById('experience-list'),
  projectsList: document.getElementById('projects-list'),
  educationList: document.getElementById('education-list'),
  certificateList: document.getElementById('certificate-list'),
  metaColorScheme: document.querySelector('meta[name="color-scheme"]'),
  metaThemeColor: document.querySelector('meta[name="theme-color"]')
};

const getValue = (obj, path) => path.split('.').reduce((acc, key) => acc?.[key], obj);

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[char]));

function getSystemTheme() {
  return darkSchemeQuery.matches ? 'dark' : 'light';
}

function getResolvedTheme() {
  return state.colorSchemeOverride || getSystemTheme();
}

function applyColorScheme(override) {
  state.colorSchemeOverride = override === 'light' || override === 'dark' ? override : null;
  const metaContent = state.colorSchemeOverride || 'light dark';
  const resolved = getResolvedTheme();

  if (elements.metaColorScheme) {
    elements.metaColorScheme.setAttribute('content', metaContent);
  }
  document.documentElement.dataset.theme = resolved;

  if (elements.metaThemeColor) {
    elements.metaThemeColor.setAttribute('content', resolved === 'light' ? '#ffffff' : '#050605');
  }

  updateA11yLabels();
}

function toggleTheme() {
  const current = getResolvedTheme();
  const target = current === 'dark' ? 'light' : 'dark';
  const system = getSystemTheme();
  const nextOverride = target === system ? null : target;

  try {
    if (nextOverride) {
      localStorage.setItem('color-scheme', nextOverride);
    } else {
      localStorage.removeItem('color-scheme');
    }
    localStorage.removeItem('theme');
  } catch {
    // Ignore storage errors
  }

  applyColorScheme(nextOverride);
}

async function loadTranslations() {
  if (state.translations) return state.translations;
  const response = await fetch('data/i18n.json');
  state.translations = await response.json();
  return state.translations;
}

function setLanguage(lang) {
  state.lang = lang;
  try {
    localStorage.setItem('preferredLang', lang);
  } catch {
    // Ignore storage errors
  }
  document.documentElement.lang = lang;
  if (elements.langToggle) {
    elements.langToggle.textContent = lang.toUpperCase();
  }
}

function toggleLanguage() {
  setLanguage(state.lang === 'tr' ? 'en' : 'tr');
  render();
}

function updateA11yLabels() {
  const langData = state.translations?.[state.lang] || state.translations?.tr;
  const a11y = langData?.a11y;
  const resolved = getResolvedTheme();

  if (elements.themeButton) {
    const label = resolved === 'dark'
      ? (a11y?.switchToLight || 'Açık temaya geç')
      : (a11y?.switchToDark || 'Koyu temaya geç');
    elements.themeButton.setAttribute('aria-label', label);
    elements.themeButton.setAttribute('aria-pressed', String(resolved === 'dark'));
  }

  if (elements.langToggle) {
    elements.langToggle.setAttribute(
      'aria-label',
      a11y?.switchLang || (state.lang === 'tr' ? 'İngilizceye geç' : 'Switch to Turkish')
    );
  }

  if (elements.menuToggle) {
    elements.menuToggle.setAttribute('aria-label', a11y?.menuToggle || 'Menüyü aç/kapat');
  }

  if (elements.navLinks && a11y?.navLabel) {
    elements.navLinks.setAttribute('aria-label', a11y.navLabel);
  }
}

function updateMeta(meta) {
  if (!meta) return;
  document.title = meta.title;
  const description = document.querySelector('meta[name="description"]');
  const ogTitle = document.querySelector('meta[property="og:title"]');
  const ogDescription = document.querySelector('meta[property="og:description"]');
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  const twitterDescription = document.querySelector('meta[name="twitter:description"]');

  if (description) description.setAttribute('content', meta.description);
  if (ogTitle) ogTitle.setAttribute('content', meta.ogTitle);
  if (ogDescription) ogDescription.setAttribute('content', meta.ogDescription);
  if (twitterTitle) twitterTitle.setAttribute('content', meta.ogTitle);
  if (twitterDescription) twitterDescription.setAttribute('content', meta.ogDescription);
}

function applyTextContent(translations) {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const value = getValue(translations, key);
    if (typeof value === 'string') {
      el.textContent = value;
    }
  });
}

function renderHeroFocus(profile) {
  if (!elements.heroFocusList || !profile?.focusItems) return;
  elements.heroFocusList.innerHTML = profile.focusItems
    .map((item) => `<span class="skill-badge">${escapeHtml(item)}</span>`)
    .join('');
}

function renderSkills(skills) {
  if (!elements.skillsList) return;
  elements.skillsList.innerHTML = '';
  skills.categories.forEach((category) => {
    const card = document.createElement('div');
    card.className = 'card reveal';
    card.innerHTML = `
      <div class="section-header">
        <h3 class="section-title">${escapeHtml(category.name)}</h3>
      </div>
      <div class="tag-row">
        ${category.items.map((item) => `<span class="skill-badge">${escapeHtml(item)}</span>`).join('')}
      </div>
    `;
    elements.skillsList.appendChild(card);
  });
}

function renderExperience(experience) {
  if (!elements.experienceList) return;
  elements.experienceList.innerHTML = '';
  experience.entries.forEach((entry) => {
    const item = document.createElement('div');
    item.className = 'card timeline-item reveal';
    item.innerHTML = `
      <div class="timeline-head">
        <div>
          <h3 class="section-title">${escapeHtml(entry.role)}</h3>
          <p class="muted">${escapeHtml(entry.company)} · ${escapeHtml(entry.location)}</p>
        </div>
        <span class="badge">${escapeHtml(entry.period)}</span>
      </div>
      <ul class="list" role="list">
        ${entry.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
      </ul>
    `;
    elements.experienceList.appendChild(item);
  });
}

function renderProjects(projects) {
  if (!elements.projectsList) return;
  elements.projectsList.innerHTML = '';

  const labels = projects.labels || {
    live: state.lang === 'tr' ? 'Canlı' : 'Live',
    demo: state.lang === 'tr' ? 'Canlı Demo' : 'Live Demo',
    repo: 'GitHub'
  };

  const items = projects.items || [];
  items.forEach((project, index) => {
    const isLive = Boolean(project.links?.demo);
    const isOddTrailingNonLive = index === items.length - 1 && items.length % 2 === 1 && !isLive;

    const card = document.createElement('article');
    card.className = [
      'card',
      'project-card',
      'reveal',
      isLive ? 'project-card--live' : '',
      isOddTrailingNonLive ? 'project-card--wide' : ''
    ].filter(Boolean).join(' ');

    const liveBadge = isLive
      ? `<span class="live-badge"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(labels.live)}</span>`
      : (project.tech?.length ? `<span class="badge">${escapeHtml(project.tech[0])}</span>` : '');

    const taglineHtml = project.tagline
      ? `<p class="project-tagline">${escapeHtml(project.tagline)}</p>`
      : '';

    const highlightsHtml = project.highlights?.length
      ? `<ul class="list project-highlights" role="list">${project.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
      : '';

    const demoLink = isLive
      ? `<a class="link-btn primary" href="${escapeHtml(project.links.demo)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(labels.demo)}: ${escapeHtml(project.name)}">${escapeHtml(labels.demo)}</a>`
      : '';

    const repoLink = project.links?.repo
      ? `<a class="link-btn" href="${escapeHtml(project.links.repo)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(labels.repo)}: ${escapeHtml(project.name)}">${escapeHtml(labels.repo)}</a>`
      : '';

    card.innerHTML = `
      <div class="project-card-head">
        <div>
          <h3 class="section-title">${escapeHtml(project.name)}</h3>
          ${taglineHtml}
        </div>
        ${liveBadge}
      </div>
      <p class="muted project-description">${escapeHtml(project.description)}</p>
      ${highlightsHtml}
      <div class="tag-row">${(project.tech || []).map((t) => `<span class="skill-badge">${escapeHtml(t)}</span>`).join('')}</div>
      <div class="project-actions">${demoLink}${repoLink}</div>
    `;
    elements.projectsList.appendChild(card);
  });
}

function renderEducation(education) {
  if (!elements.educationList) return;
  elements.educationList.innerHTML = '';
  education.entries.forEach((entry) => {
    const item = document.createElement('div');
    item.className = 'card timeline-item reveal';
    item.innerHTML = `
      <div class="timeline-head">
        <div>
          <h3 class="section-title">${escapeHtml(entry.institution)}</h3>
          <p class="muted">${escapeHtml(entry.degree)} · ${escapeHtml(entry.location)}</p>
        </div>
        <span class="badge">${escapeHtml(entry.period)}</span>
      </div>
      <p class="muted">${escapeHtml(entry.details)}</p>
    `;
    elements.educationList.appendChild(item);
  });
}

function renderCertificates(certificates) {
  if (!elements.certificateList) return;
  elements.certificateList.innerHTML = '';
  certificates.items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    elements.certificateList.appendChild(li);
  });
}

function renderContact(contact, about) {
  if (elements.contactLocation && contact?.location) {
    elements.contactLocation.textContent = contact.location;
  }
  if (elements.contactEmail && about?.details?.email) {
    elements.contactEmail.href = `mailto:${about.details.email}`;
  }
}

function renderAboutDetails(details) {
  if (!details) return;
  const { location, email } = details;
  if (elements.aboutLocation) elements.aboutLocation.textContent = location;
  if (elements.aboutEmail) elements.aboutEmail.textContent = email;
  if (elements.aboutEmailLink) elements.aboutEmailLink.href = `mailto:${email}`;
}

function observeReveals() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  targets.forEach((el) => {
    if (!el.classList.contains('is-visible')) {
      observer.observe(el);
    }
  });
}

function closeMobileMenu({ restoreFocus = false } = {}) {
  if (!elements.navLinks?.classList.contains('open')) return;
  elements.navLinks.classList.remove('open');
  elements.menuToggle?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) {
    elements.menuToggle?.focus();
  }
}

function setActiveNav() {
  if (!elements.navLinks) return;
  const links = Array.from(elements.navLinks.querySelectorAll('a'));
  const fromTop = window.scrollY + 130;
  links.forEach((link) => {
    const section = document.querySelector(link.getAttribute('href'));
    if (!section) return;
    const offsetTop = section.offsetTop;
    const offsetBottom = offsetTop + section.offsetHeight;
    const isActive = fromTop >= offsetTop && fromTop < offsetBottom;
    link.classList.toggle('active', isActive);
  });
}

async function render() {
  const translations = await loadTranslations();
  const langData = translations[state.lang] || translations.tr;

  setLanguage(state.lang);
  applyTextContent(langData);
  renderHeroFocus(langData.hero?.profile);
  renderSkills(langData.skills);
  renderExperience(langData.experience);
  renderProjects(langData.projects);
  renderEducation(langData.education);
  renderCertificates(langData.certificates);
  renderAboutDetails(langData.about?.details);
  renderContact(langData.contact, langData.about);
  updateMeta(langData.meta);
  updateA11yLabels();
  observeReveals();
  setActiveNav();
}

function bindEvents() {
  elements.langToggle?.addEventListener('click', toggleLanguage);
  elements.themeButton?.addEventListener('click', toggleTheme);

  elements.menuToggle?.addEventListener('click', () => {
    const isOpen = elements.navLinks.classList.toggle('open');
    elements.menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  elements.navLinks?.addEventListener('click', (event) => {
    if (event.target.tagName === 'A') {
      closeMobileMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileMenu({ restoreFocus: true });
    }
  });

  document.addEventListener('click', (event) => {
    if (!elements.navLinks?.classList.contains('open')) return;
    const target = event.target;
    if (!elements.navLinks.contains(target) && !elements.menuToggle?.contains(target)) {
      closeMobileMenu();
    }
  });

  darkSchemeQuery.addEventListener('change', () => {
    if (!state.colorSchemeOverride) {
      applyColorScheme(null);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === 'color-scheme') {
      applyColorScheme(event.newValue);
    }
  });

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      setActiveNav();
      scrollTicking = false;
    });
  }, { passive: true });
}

(function init() {
  document.documentElement.classList.add('js-enabled');
  applyColorScheme(state.colorSchemeOverride);
  if (elements.year) {
    elements.year.textContent = new Date().getFullYear();
  }
  bindEvents();
  render();
})();
