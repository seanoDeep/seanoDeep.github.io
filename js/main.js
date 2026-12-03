/* ================================================================
   Alex Chen | 个人作品集网站 - 交互脚本
   ================================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ========== 打字机效果 ========== */
  const typedEl = document.getElementById('typed-text');
  const words = [
    '产品赋能变现',
    '前端工程',
    '自动化办公',
    '内容创作者',
    '售前工程'
  ];
  let wordIdx = 0;
  let charIdx = 0;
  let isDeleting = false;
  let typeSpeed = 100;

  function type() {
    if (!typedEl) return;
    const current = words[wordIdx];
    if (isDeleting) {
      charIdx--;
      typeSpeed = 50;
    } else {
      charIdx++;
      typeSpeed = 100;
    }
    typedEl.textContent = current.substring(0, charIdx);

    if (!isDeleting && charIdx === current.length) {
      typeSpeed = 1500;
      isDeleting = true;
    } else if (isDeleting && charIdx === 0) {
      isDeleting = false;
      wordIdx = (wordIdx + 1) % words.length;
      typeSpeed = 300;
    }
    setTimeout(type, typeSpeed);
  }
  type();

  /* ========== 主题切换 ========== */
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = themeToggle.querySelector('i');
  let savedTheme = 'light';
  try {
    savedTheme = localStorage.getItem('theme') || savedTheme;
  } catch (error) {
    console.warn('[Theme] 无法读取主题偏好：', error);
  }
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch (error) {
      console.warn('[Theme] 无法保存主题偏好：', error);
    }
    updateThemeIcon(next);
  });

  function updateThemeIcon(theme) {
    themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    themeToggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
  }

  /* ========== 页面内搜索 ========== */
  document.querySelectorAll('.site-search').forEach(searchForm => {
    const searchInput = searchForm.querySelector('input');
    const searchStatus = searchForm.querySelector('.search-status');
    let highlightedTarget = null;
    let highlightTimeout;

    searchForm.addEventListener('submit', event => {
      event.preventDefault();
      if (window.innerWidth <= 480 && !searchForm.classList.contains('is-expanded')) {
        searchForm.classList.add('is-expanded');
        searchForm.querySelector('button[type="submit"]').setAttribute('aria-expanded', 'true');
        searchInput.focus();
        return;
      }

      const query = searchInput.value.trim().toLocaleLowerCase();
      if (!query) {
        searchStatus.textContent = '请输入要搜索的关键词。';
        searchInput.focus();
        return;
      }

      const match = Array.from(document.querySelectorAll(
        'h1, h2, h3, h4, p, .service-card, .feature-card, .video-card, .review-item'
      )).find(element =>
        !element.closest('header, footer, .modal-overlay') &&
        element.textContent.toLocaleLowerCase().includes(query)
      );

      if (!match) {
        searchStatus.textContent = `当前页面未找到“${searchInput.value.trim()}”。`;
        return;
      }

      const target = match.closest('.service-card, .feature-card, .video-card, .review-item') || match;
      if (highlightedTarget) highlightedTarget.classList.remove('search-result');
      window.clearTimeout(highlightTimeout);
      highlightedTarget = target;
      target.classList.add('search-result');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchStatus.textContent = `已找到：${match.textContent.trim().slice(0, 80)}`;
      highlightTimeout = window.setTimeout(() => {
        target.classList.remove('search-result');
        highlightedTarget = null;
      }, 2200);
    });

    document.addEventListener('click', event => {
      if (searchForm.contains(event.target)) return;
      searchForm.classList.remove('is-expanded');
      searchForm.querySelector('button[type="submit"]').setAttribute('aria-expanded', 'false');
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth <= 480) return;
      searchForm.classList.remove('is-expanded');
      searchForm.querySelector('button[type="submit"]').setAttribute('aria-expanded', 'false');
    });
  });

  /* ========== 首页云端视频轮播 ========== */
  const mediaShowcase = document.querySelector('.media-showcase');
  if (mediaShowcase) {
    const video = document.getElementById('media-video');
    const status = document.getElementById('media-video-status');
    const counter = document.getElementById('media-video-counter');
    const previousButton = document.getElementById('media-video-previous');
    const nextButton = document.getElementById('media-video-next');
    const playableVideoTypes = {
      mp4: 'video/mp4',
      webm: 'video/webm',
      ogv: 'video/ogg'
    };
    let playlist = [];
    let currentIndex = -1;

    function setVideoStatus(message) {
      status.textContent = message;
    }

    function getMediaBase(source) {
      if (typeof source !== 'string' || !source.trim()) {
        throw new Error('media.json 需要配置素材根地址 source。');
      }

      const base = new URL(source.trim(), window.location.href);
      if (base.protocol !== 'https:' &&
          !(base.protocol === 'http:' && base.origin === window.location.origin)) {
        throw new Error('素材根地址必须使用 HTTPS，或使用本站同源地址。');
      }
      if (base.search || base.hash) {
        throw new Error('素材根地址不能包含查询参数或片段。');
      }
      if (!base.pathname.endsWith('/')) base.pathname += '/';
      return base;
    }

    function getMediaUrl(key, base) {
      if (typeof key !== 'string' || !key.trim()) {
        throw new Error('素材 key 不能为空。');
      }

      const normalizedKey = key.trim().replace(/^\/+/, '');
      if (/^[a-z][a-z\d+.-]*:/i.test(normalizedKey) || normalizedKey.startsWith('//')) {
        throw new Error('素材 key 必须是相对于 source 的路径。');
      }

      const url = new URL(normalizedKey, base);
      if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
        throw new Error('素材 key 不能跳出 source 指定的目录。');
      }
      return url;
    }

    function playVideo(index) {
      if (playlist.length === 0) return;
      currentIndex = (index + playlist.length) % playlist.length;
      const item = playlist[currentIndex];
      mediaShowcase.classList.add('has-source');
      mediaShowcase.hidden = false;
      video.src = item.url.href;
      video.hidden = false;
      video.load();
      counter.textContent = `${currentIndex + 1} / ${playlist.length}`;
      setVideoStatus(item.label);

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setVideoStatus(`${item.label} · 点击播放器开始播放`);
        return;
      }

      video.play().catch(error => {
        if (error.name === 'AbortError') return;
        if (error.name === 'NotAllowedError') {
          setVideoStatus(`${item.label} · 点击播放器开始播放`);
          return;
        }
        console.error('[Media] 首页视频播放失败：', item.url.href, error);
        mediaShowcase.hidden = true;
      });
    }

    previousButton.addEventListener('click', () => playVideo(currentIndex - 1));
    nextButton.addEventListener('click', () => playVideo(currentIndex + 1));
    video.addEventListener('ended', () => playVideo(currentIndex + 1));
    video.addEventListener('error', () => {
      if (currentIndex < 0) return;
      const item = playlist[currentIndex];
      const error = video.error;
      console.error('[Media] 首页视频加载失败：', item.url.href, error);
      mediaShowcase.hidden = true;
    });

    async function loadVideoPlaylist() {
      try {
        const response = await fetch('./media.json', { cache: 'no-store' });
        if (!response.ok) throw new Error(`media.json 请求失败（HTTP ${response.status}）。`);

        const manifest = await response.json();
        if (!manifest || !Array.isArray(manifest.list)) {
          throw new Error('media.json 格式无效：需要包含 list 数组。');
        }
        const mediaBase = getMediaBase(manifest.source);

        const videos = [];
        const unsupported = [];
        for (const item of manifest.list) {
          if (!item || item.type !== 'video' || typeof item.key !== 'string' || !item.key.trim()) continue;

          try {
            const url = getMediaUrl(item.key, mediaBase);

            const fileName = url.pathname.split('/').pop() || '云端视频';
            let label = fileName;
            try {
              label = decodeURIComponent(fileName);
            } catch (error) {
              console.warn('[Media] 视频文件名编码无效：', fileName, error);
            }

            const entry = { url, label };
            const extension = url.pathname.split('.').pop().toLowerCase();
            if (playableVideoTypes[extension] && video.canPlayType(playableVideoTypes[extension])) {
              videos.push(entry);
            } else {
              unsupported.push(entry);
            }
          } catch (error) {
            console.warn('[Media] 跳过无效的视频地址：', item.key, error);
          }
        }

        if (videos.length === 0) {
          console.info('[Media] 未找到当前浏览器可播放的视频，已隐藏视频页。', unsupported.map(item => item.label));
          return;
        }

        playlist = videos;
        previousButton.disabled = videos.length < 2;
        nextButton.disabled = videos.length < 2;
        playVideo(0);
      } catch (error) {
        mediaShowcase.hidden = true;
        console.error('[Media] 无法加载首页视频清单：', error);
      }
    }

    loadVideoPlaylist();
  }

  /* ========== 导航栏滚动效果 ========== */
  const header = document.getElementById('header');
  const backToTop = document.getElementById('back-to-top');
  const backToTopThreshold = backToTop ? Number(backToTop.dataset.showAfter) || 600 : 600;

  window.addEventListener('scroll', () => {
    // 导航栏阴影
    header.classList.toggle('scrolled', window.scrollY > 50);

    // 回到顶部按钮
    if (backToTop) backToTop.classList.toggle('show', window.scrollY > backToTopThreshold);

    // 高亮当前导航链接
    updateActiveNav();
  });

  /* ========== 移动端菜单 ========== */
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navBackdrop = document.getElementById('nav-backdrop');

  function openMobileMenu() {
    navMenu.classList.add('show');
    navBackdrop.classList.add('show');
    navToggle.querySelector('i').className = 'fas fa-times';
    navToggle.setAttribute('aria-label', '关闭导航菜单');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    navMenu.classList.remove('show');
    navBackdrop.classList.remove('show');
    navToggle.querySelector('i').className = 'fas fa-bars';
    navToggle.setAttribute('aria-label', '打开导航菜单');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    // 收起所有展开的子菜单，重置状态
    navMenu.querySelectorAll('.nav__dropdown-wrapper.open, .nav__submenu-wrapper.open').forEach(w => {
      w.classList.remove('open');
    });
  }

  navToggle.addEventListener('click', () => {
    navMenu.classList.contains('show') ? closeMobileMenu() : openMobileMenu();
  });

  navBackdrop.addEventListener('click', closeMobileMenu);

  // 点击导航链接后关闭菜单（排除下拉触发链接）
  document.querySelectorAll('.nav__link:not(.nav__link--dropdown)').forEach(link => {
    link.addEventListener('click', () => closeMobileMenu());
  });

  /* ========== 移动端 Accordion 多级菜单 ========== */
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  function isMobile() {
    return isTouchDevice || window.innerWidth <= 768;
  }

  /**
   * 关闭所有展开的一级菜单（及其内部的二级菜单）
   */
  function closeAllDropdowns() {
    document.querySelectorAll('.nav__dropdown-wrapper.open').forEach(w => {
      w.classList.remove('open');
      w.querySelectorAll('.nav__submenu-wrapper.open').forEach(sw => sw.classList.remove('open'));
    });
  }

  /**
   * 一级菜单点击：展开/收起（手风琴互斥）
   * 仅对含有 collapse-inner 的下拉生效，无内容的链接正常跳转
   */
  document.querySelectorAll('.nav__link--dropdown:not(.nav__link--news)').forEach(dropdownLink => {
    const wrapper = dropdownLink.closest('.nav__dropdown-wrapper');
    const hasContent = wrapper && wrapper.querySelector('.collapse-inner');

    dropdownLink.addEventListener('click', function (e) {
      if (!hasContent) return; // 无下拉内容，放行默认跳转
      e.preventDefault();
      if (!isMobile()) return;

      const wasOpen = wrapper.classList.contains('open');

      if (wasOpen) {
        // 收起当前（不影响其他已展开项）
        wrapper.classList.remove('open');
        wrapper.querySelectorAll('.nav__submenu-wrapper.open').forEach(sw => sw.classList.remove('open'));
      } else {
        // 展开：先关闭其他一级菜单（手风琴互斥）
        document.querySelectorAll('.nav__dropdown-wrapper.open').forEach(w => {
          if (w === wrapper) return;
          w.classList.remove('open');
          w.querySelectorAll('.nav__submenu-wrapper.open').forEach(sw => sw.classList.remove('open'));
        });
        wrapper.classList.add('open');
      }
    });
  });

  /**
   * 新闻资讯：新标签页打开（target="_blank"），同时展开子菜单且不折叠父级
   * 不调用 preventDefault，保留浏览器原生新窗口行为
   */
  const newsLink = document.getElementById('nav-news-link');
  if (newsLink) {
    const newsWrapper = newsLink.closest('.nav__dropdown-wrapper');
    newsLink.addEventListener('click', () => {
      if (!newsWrapper || !isMobile()) return;
      // 已展开 → 保持展开；未展开 → 展开（与其它一级菜单一致，互斥收起其他项）
      if (!newsWrapper.classList.contains('open')) {
        document.querySelectorAll('.nav__dropdown-wrapper.open').forEach(w => {
          w.classList.remove('open');
          w.querySelectorAll('.nav__submenu-wrapper.open').forEach(sw => sw.classList.remove('open'));
        });
        newsWrapper.classList.add('open');
      }
    });
  }

  /**
   * 二级子菜单点击：展开/收起
   */
  document.querySelectorAll('.nav__dropdown-link--sub').forEach(subLink => {
    subLink.addEventListener('click', function (e) {
      if (!isMobile()) return;
      e.preventDefault();
      e.stopPropagation();
      const wrapper = this.closest('.nav__submenu-wrapper');
      if (!wrapper) return;
      wrapper.classList.toggle('open');
    });
  });

  /**
   * 桌面端：点击外部关闭所有展开的下拉菜单
   */
  document.addEventListener('click', (e) => {
    if (isMobile()) return;
    // 点击在 nav__dropdown-wrapper 内部 → 不关闭
    if (e.target.closest('.nav__dropdown-wrapper')) return;
    closeAllDropdowns();
  });

  /**
   * 其他下拉链接点击：关闭菜单（排除已单独处理的）
   */
  document.querySelectorAll('.nav__dropdown-link').forEach(link => {
    link.addEventListener('click', () => {
      if (!isMobile()) return;
      if (link.classList.contains('nav__dropdown-link--sub')) return;
      closeMobileMenu();
    });
  });

  /* ========== 当前导航高亮 ========== */
  function updateActiveNav() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav__link');
    let current = '';

    // 非首页（无站内锚点分区）不做高亮判定
    if (sections.length === 0) return;

    sections.forEach(section => {
      const top = section.offsetTop - 100;
      if (window.scrollY >= top) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  }

  /* ========== 数字递增动画 ========== */
  function animateCounters() {
    document.querySelectorAll('.about__stat-number').forEach(counter => {
      const target = +counter.dataset.count;
      if (counter.dataset.animated) return;
      counter.dataset.animated = 'true';

      const duration = 2000;
      const step = (timestamp) => {
        if (!counter._start) counter._start = timestamp;
        const progress = Math.min((timestamp - counter._start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out
        counter.textContent = Math.floor(eased * target);
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ========== 滚动触发动画 ========== */
  const observerOptions = { threshold: 0.2, rootMargin: '0px 0px -50px 0px' };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // 数字递增
        if (entry.target.closest('#about')) animateCounters();
      }
    });
  }, observerOptions);

  // 观察 about 区域
  const aboutSection = document.getElementById('about');
  if (aboutSection) observer.observe(aboutSection);

  /* ========== 联系表单提交 ========== */
  const contactModal = document.getElementById('contact-modal');
  const contactModalClose = document.getElementById('contact-modal-close');
  const contactForm = document.getElementById('contact-form');

  // 打开联系弹窗
  function openContactModal() {
    if (contactModal) {
      contactModal.classList.add('show');
      document.body.style.overflow = 'hidden';
    }
  }

  // 关闭联系弹窗
  function closeContactModal() {
    if (contactModal) {
      contactModal.classList.remove('show');
      document.body.style.overflow = '';
    }
  }

  if (contactModalClose && contactModal) {
    contactModalClose.addEventListener('click', closeContactModal);
    contactModal.addEventListener('click', (e) => {
      if (e.target === contactModal) closeContactModal();
    });
  }

  const contactOpen = document.getElementById('contact-open');
  if (contactOpen) {
    contactOpen.addEventListener('click', openContactModal);
  }

  // ESC 关闭联系弹窗
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && contactModal && contactModal.classList.contains('show')) {
      closeContactModal();
    }
  });

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('.btn');
      const btnText = btn.querySelector('.btn__text');

      // 收集表单数据
      const name = document.getElementById('contact-name').value.trim();
      const email = document.getElementById('contact-email').value.trim();
      const subject = document.getElementById('contact-subject').value.trim();
      const message = document.getElementById('contact-message').value.trim();

      // 构建邮件正文
      const body = `姓名：${name}\n邮箱：${email}\n主题：${subject || '（无）'}\n\n需求描述：\n${message}`;

      // 构建 mailto 链接
      const mailtoLink = `mailto:1049329211@qq.com?subject=${encodeURIComponent(subject || '来自网站的咨询')}&body=${encodeURIComponent(body)}`;
      btnText.textContent = '正在打开邮件客户端…';
      window.location.href = mailtoLink;
      window.setTimeout(() => {
        btnText.textContent = '打开邮件草稿';
      }, 1500);
    });
  }

  /* ========== 页脚订阅表单 → 邮件草稿 ========== */
  const subscribeForm = document.getElementById('subscribe-form');
  const subscribeEmail = document.getElementById('subscribe-email');

  if (subscribeForm) {
    subscribeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = subscribeEmail.value.trim();
      const subject = encodeURIComponent('HaiBus 动态订阅申请');
      const body = encodeURIComponent(`请将以下邮箱加入 HaiBus 动态订阅：\n${email}`);
      window.location.href = `mailto:1049329211@qq.com?subject=${subject}&body=${body}`;
    });
  }

  /* ========== 初始触发（页面加载时已可见的元素） ========== */
  setTimeout(() => {
    const aboutRect = aboutSection ? aboutSection.getBoundingClientRect() : null;
    if (aboutRect && aboutRect.top < window.innerHeight) animateCounters();
  }, 300);

  /* ========== 登录 / 注册弹窗 ========== */
  const loginModal = document.getElementById('login-modal');
  const navLogin = document.getElementById('nav-login');
  const modalClose = document.getElementById('modal-close');
  const btnLogin = document.getElementById('btn-login');
  const btnRegister = document.getElementById('btn-register');
  const passwordToggle = document.getElementById('password-toggle');
  const loginPassword = document.getElementById('login-password');
  const loginUsername = document.getElementById('login-username');
  const loginForm = document.getElementById('login-form');

  // 打开弹窗
  if (navLogin && loginModal) {
    navLogin.addEventListener('click', () => {
      loginModal.classList.add('show');
      document.body.style.overflow = 'hidden';
    });
  }

  // 关闭弹窗
  function closeModal() {
    loginModal.classList.remove('show');
    document.body.style.overflow = '';
  }

  if (modalClose && loginModal) {
    modalClose.addEventListener('click', closeModal);
    // 点击遮罩关闭
    loginModal.addEventListener('click', (e) => {
      if (e.target === loginModal) closeModal();
    });
  }

  // ESC 关闭
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && loginModal && loginModal.classList.contains('show')) {
      closeModal();
    }
  });

  // 密码显示/隐藏
  if (passwordToggle && loginPassword) {
    passwordToggle.addEventListener('click', () => {
      const isPassword = loginPassword.type === 'password';
      loginPassword.type = isPassword ? 'text' : 'password';
      passwordToggle.className = isPassword ? 'fas fa-eye-slash form__password-toggle' : 'fas fa-eye form__password-toggle';
    });
  }

  // 基础验证
  function validateLoginForm() {
    const username = loginUsername.value.trim();
    const password = loginPassword.value.trim();
    if (!username) {
      alert('请输入用户名或邮箱');
      return false;
    }
    if (!password) {
      alert('请输入密码');
      return false;
    }
    if (password.length < 6) {
      alert('密码长度不能少于 6 位');
      return false;
    }
    return true;
  }

  // 登录按钮
  if (btnLogin) {
    btnLogin.addEventListener('click', () => {
      if (validateLoginForm()) {
        alert('该用户无登录权限');
        loginForm.reset();
      }
    });
  }

  // 注册按钮
  if (btnRegister) {
    btnRegister.addEventListener('click', () => {
      if (validateLoginForm()) {
        alert('该用户无注册权限');
        loginForm.reset();
      }
    });
  }

  /* ========== Hero 3D 卡牌轮播 ========== */
  const carouselStage = document.getElementById('hero-carousel-stage');
  const carouselPrev = document.getElementById('hero-carousel-prev');
  const carouselNext = document.getElementById('hero-carousel-next');
  const carouselContainer = document.getElementById('hero-carousel');

  if (carouselStage && carouselPrev && carouselNext) {
    const allCards = Array.from(carouselStage.querySelectorAll('.hero__carousel-card'));
    let currentIndex = 0;
    let autoPlayTimer = null;
    let isPaused = false;

    const STATES = ['hidden-left', 'prev', 'active', 'next', 'hidden-right'];

    function updateCarousel(index) {
      const total = allCards.length;
      if (total === 0) return;

      const prevIndex = currentIndex;
      currentIndex = ((index % total) + total) % total;

      // 检测首尾循环：前进时尾→首，后退时首→尾
      const isWrapForward = prevIndex === total - 1 && currentIndex === 0;
      const isWrapBackward = prevIndex === 0 && currentIndex === total - 1;

      // ---- 三相渲染管线，确保 transition:none 在 paint 前生效 ----
      // Phase 1：标记横跨卡片，禁用过渡，强制布局刷新
      const crossingCards = [];

      allCards.forEach((card, i) => {
        const offset = i - currentIndex;
        const prevOffset = i - prevIndex;

        const crossesCenter = (isWrapForward && prevOffset < 0 && offset >= 1) ||
                              (isWrapBackward && prevOffset > 0 && offset <= -1);

        if (crossesCenter) {
          card.style.transition = 'none';
          crossingCards.push(card);
        }
      });

      // 强制一次全局布局刷新：确保 transition:none 被浏览器引擎记录
      if (crossingCards.length) {
        void carouselStage.offsetHeight;
      }

      // Phase 2：清空所有卡牌状态，再为可见卡牌分配新状态
      allCards.forEach(card => {
        STATES.forEach(s => card.classList.remove(s));
      });

      allCards.forEach((card, i) => {
        const offset = i - currentIndex;

        if (offset === 0) {
          card.classList.add('active');
          card.tabIndex = 0;
          card.setAttribute('aria-hidden', 'false');
        } else if (offset === -1 || offset === total - 1) {
          card.classList.add('prev');
          card.tabIndex = -1;
          card.setAttribute('aria-hidden', 'true');
        } else if (offset === 1 || offset === -(total - 1)) {
          card.classList.add('next');
          card.tabIndex = -1;
          card.setAttribute('aria-hidden', 'true');
        } else if (offset < 0) {
          card.classList.add('hidden-left');
          card.tabIndex = -1;
          card.setAttribute('aria-hidden', 'true');
        } else {
          card.classList.add('hidden-right');
          card.tabIndex = -1;
          card.setAttribute('aria-hidden', 'true');
        }
      });

      // Phase 3：下一帧恢复过渡，确保当前帧以 transition:none 完成 paint
      if (crossingCards.length) {
        requestAnimationFrame(() => {
          crossingCards.forEach(c => { c.style.transition = ''; });
        });
      }
    }

    function goNext() {
      updateCarousel(currentIndex + 1);
    }

    function goPrev() {
      updateCarousel(currentIndex - 1);
    }

    function startAutoPlay() {
      stopAutoPlay();
      autoPlayTimer = setInterval(() => {
        if (!isPaused) goNext();
      }, 4000);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    carouselPrev.addEventListener('click', () => {
      goPrev();
      startAutoPlay();
    });

    carouselNext.addEventListener('click', () => {
      goNext();
      startAutoPlay();
    });

    // 鼠标悬停暂停
    if (carouselContainer) {
      carouselContainer.addEventListener('mouseenter', () => { isPaused = true; });
      carouselContainer.addEventListener('mouseleave', () => { isPaused = false; });
    }

    // 触摸滑动支持
    let touchStartX = 0;
    let touchEndX = 0;

    carouselStage.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      isPaused = true;
    }, { passive: true });

    carouselStage.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      isPaused = false;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 50) {
        if (diff > 0) goNext();
        else goPrev();
        startAutoPlay();
      }
    });

    // 卡牌点击跳转（事件委托 + 防重复点击）
    let cardClickLocked = false;

    carouselStage.addEventListener('click', (e) => {
      const card = e.target.closest('.hero__carousel-card');
      if (!card) return;

      // 仅 active 卡牌响应点击
      if (!card.classList.contains('active')) return;

      // 防重复点击：300ms 内忽略后续点击
      if (cardClickLocked) return;
      cardClickLocked = true;
      setTimeout(() => { cardClickLocked = false; }, 300);

      const href = card.dataset.href;
      const target = card.dataset.target;

      // 点击反馈动画
      card.classList.add('clicked');
      card.addEventListener('animationend', () => {
        card.classList.remove('clicked');
      }, { once: true });

      // 路由分发
      if (!href) return;

      if (target === 'anchor') {
        // 页面内锚点：先关闭移动端菜单，再平滑滚动
        if (typeof closeMobileMenu === 'function') closeMobileMenu();
        const el = document.querySelector(href);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (target === 'url') {
        const destination = new URL(href, window.location.href);
        if (destination.protocol !== 'http:' && destination.protocol !== 'https:' && destination.protocol !== 'file:') return;
        if (destination.origin === window.location.origin || destination.protocol === 'file:') {
          window.location.assign(destination.href);
        } else {
          window.open(destination.href, '_blank', 'noopener,noreferrer');
        }
      }
    });

    carouselStage.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.hero__carousel-card.active');
      if (!card) return;
      e.preventDefault();
      card.click();
    });

    // 初始化
    updateCarousel(0);
    startAutoPlay();
  }

});