// Theme Toggle
    window.toggleTheme = function () {
      var isDark = document.body.classList.toggle('dark');
      document.getElementById('sunIcon').classList.toggle('hidden', isDark);
      document.getElementById('moonIcon').classList.toggle('hidden', !isDark);
    };

    // Navigation Drawer
    window.toggleMenu = function () {
      var drawer = document.getElementById('navDrawer');
      var isOpening = drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden', !isOpening);
      document.getElementById('menuToggleBtn').setAttribute('aria-expanded', String(isOpening));
      document.getElementById('menuOpenIcon').classList.toggle('hidden', isOpening);
      document.getElementById('menuCloseIcon').classList.toggle('hidden', !isOpening);
    };

    window.closeMenu = function () {
      document.getElementById('navDrawer').classList.add('hidden');
      document.getElementById('menuToggleBtn').setAttribute('aria-expanded', 'false');
      document.getElementById('menuOpenIcon').classList.remove('hidden');
      document.getElementById('menuCloseIcon').classList.add('hidden');
    };

    // Account Modal
    window.switchAuthTab = function (tab) {
      var isLogin = tab === 'login';
      document.getElementById('loginView').classList.toggle('hidden', !isLogin);
      document.getElementById('registerView').classList.toggle('hidden', isLogin);
      document.getElementById('accountStatus').classList.add('hidden');
    };

    window.openAccountModal = function (tab) {
      window.closeMenu();
      window.switchAuthTab(tab || 'login');
      document.getElementById('accountModal').classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    };

    window.closeAccountModal = function () {
      document.getElementById('accountModal').classList.add('hidden');
      document.body.style.overflow = '';
    };

    // Project Detail Modal
    var projects = [
      {
        code: '01 · Project',
        title: 'Maarifabooks',
        desc: 'Maarifabooks ni jukwaa la kidijitali la vitabu linalorahisisha upatikanaji na usomaji wa maarifa mtandaoni kwa kasi na urahisi kwenye simu na kompyuta.',
        img: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80',
        tags: ['Web Platform', 'Next.js', 'Digital Product']
      },
      {
        code: '02 · Project',
        title: 'Lumbwadigital ai',
        desc: 'Ni mradi kutengeneza picha online. Zana ya kisasa ya AI inayowawezesha watumiaji na biashara kuunda picha za ubora wa juu moja kwa moja mtandaoni.',
        img: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80',
        tags: ['AI Automation', 'Image Generation', 'Web App']
      }
    ];

    window.openProjectModal = function (idx) {
      var p = projects[idx];
      if (!p) return;
      document.getElementById('modalProjImg').src = p.img;
      document.getElementById('modalProjImg').alt = p.title;
      document.getElementById('modalProjCode').textContent = p.code;
      document.getElementById('modalProjTitle').textContent = p.title;
      document.getElementById('modalProjDesc').textContent = p.desc;
      document.getElementById('modalProjTags').innerHTML = p.tags.map(function (t) {
        return '<span class="px-3 py-1 rounded-full text-xs font-bold border themed-border">' + t + '</span>';
      }).join('');
      document.getElementById('projectModal').classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    };

    window.closeProjectModal = function () {
      document.getElementById('projectModal').classList.add('hidden');
      document.body.style.overflow = '';
    };

    // Copy Email
    window.copyEmail = function () {
      var el = document.createElement('textarea');
      el.value = 'baruatata@proton.me';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      var fb = document.getElementById('copyFeedback');
      fb.classList.remove('hidden');
      setTimeout(function () { fb.classList.add('hidden'); }, 2200);
    };

    // Build Starburst Path
    (function () {
      var pathEl = document.getElementById('starburstPath');
      var cx = 50, cy = 50, outerR = 49, innerR = 42, points = 32, d = '';
      for (var i = 0; i < points * 2; i++) {
        var r = i % 2 === 0 ? outerR : innerR;
        var a = (Math.PI * i) / points - Math.PI / 2;
        d += (i === 0 ? 'M ' : ' L ') + (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
      }
      pathEl.setAttribute('d', d + ' Z');
    })();

    // Render Infinite Marquee
    (function () {
      var skills = ['AI Automation', 'Next.js', 'React', 'TypeScript', 'Node.js', 'Python', 'PostgreSQL', 'Supabase', 'Lumbwa Digital'];
      document.getElementById('marqueeTrack').innerHTML = skills.concat(skills).map(function (s) {
        return '<span class="mx-5 text-sm sm:text-base font-bold text-white flex items-center gap-5">' + s + '<span class="text-[#DC2626]">•</span></span>';
      }).join('');
    })();

    // Render 15 Technologies with Real Official Logos
    (function () {
      var neonSvg =
        '<svg viewBox="0 0 36 36" class="w-9 h-9" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="3" y="3" width="30" height="30" rx="8" fill="#0E2A22"/>' +
          '<path d="M10.5 25.5V10.5H15.2L21.5 19.6V10.5H25.5V25.5H20.8L14.5 16.4V25.5H10.5Z" fill="#00E599"/>' +
        '</svg>';
      var restSvg =
        '<svg viewBox="0 0 36 36" class="w-9 h-9" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="2" y="2" width="32" height="32" rx="9" fill="rgba(220,38,38,0.12)"/>' +
          '<path d="M14 11C12.2 11 11.5 12 11.5 13.8V15.7C11.5 16.9 10.6 17.7 9.5 18C10.6 18.3 11.5 19.1 11.5 20.3V22.2C11.5 24 12.2 25 14 25" stroke="#DC2626" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M22 11C23.8 11 24.5 12 24.5 13.8V15.7C24.5 16.9 25.4 17.7 26.5 18C25.4 18.3 24.5 19.1 24.5 20.3V22.2C24.5 24 23.8 25 22 25" stroke="#DC2626" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>';
      var aiSvg =
        '<svg viewBox="0 0 36 36" class="w-9 h-9" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="2" y="2" width="32" height="32" rx="9" fill="rgba(220,38,38,0.12)"/>' +
          '<path d="M18 7.5L20.3 14.2L27 16.5L20.3 18.8L18 25.5L15.7 18.8L9 16.5L15.7 14.2L18 7.5Z" fill="#DC2626"/>' +
          '<circle cx="26" cy="10" r="2" fill="#DC2626"/>' +
        '</svg>';

      var items = [
        { name: 'Next.js', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nextjs/nextjs-original.svg', invert: true },
        { name: 'React', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg' },
        { name: 'TypeScript', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg' },
        { name: 'JavaScript', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg' },
        { name: 'Node.js', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg' },
        { name: 'Python', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg' },
        { name: 'PostgreSQL', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg' },
        { name: 'Neon', svg: neonSvg },
        { name: 'Supabase', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/supabase/supabase-original.svg' },
        { name: 'Vercel', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vercel/vercel-original.svg', invert: true },
        { name: 'GitHub', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/github/github-original.svg', invert: true },
        { name: 'Figma', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/figma/figma-original.svg' },
        { name: 'Canva', img: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/canva/canva-original.svg' },
        { name: 'REST APIs', svg: restSvg },
        { name: 'AI Automation', svg: aiSvg }
      ];

      document.getElementById('techGrid').innerHTML = items.map(function (t) {
        var logo = t.svg
          ? t.svg
          : '<img src="' + t.img + '" alt="' + t.name + ' logo" loading="lazy" class="w-9 h-9 object-contain' + (t.invert ? ' logo-invert-dark' : '') + '" />';
        return (
          '<div class="surface border rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center gap-3 text-center hover:border-[#DC2626] hover:-translate-y-1 transition-all">' +
            '<div class="w-10 h-10 flex items-center justify-center">' + logo + '</div>' +
            '<span class="text-xs sm:text-sm font-bold leading-tight">' + t.name + '</span>' +
          '</div>'
        );
      }).join('');
    })();

    // Render FAQ Accordion
    (function () {
      var faqs = [
        { q: 'Ninaanzaje kufanya mradi?', a: 'Tuma ujumbe kupitia fomu ya mawasiliano au barua pepe baruatata@proton.me ukieleza wazo lako, kisha tutapanga mazungumzo mafupi.' },
        { q: 'Unatoa huduma zipi?', a: 'Ninatoa Utengenezaji wa Tovuti, Uendeshaji wa AI (AI Automation), Bidhaa za Kidijitali, na Ubunifu wa Picha.' },
        { q: 'Mradi huchukua muda gani?', a: 'Muda hutegemea ukubwa wa mradi. Tovuti ya kawaida huchukua wiki 1–3, na mifumo mikubwa au AI automation huchukua wiki 3–6.' },
        { q: 'Nawezaje kuwasiliana nawe?', a: 'Unaweza kuniandikia kupitia baruatata@proton.me au kutumia fomu iliyoko kwenye sehemu ya Wasiliana Nami.' }
      ];

      document.getElementById('faqList').innerHTML = faqs.map(function (f) {
        return (
          '<div class="faq-item surface border rounded-2xl overflow-hidden" data-open="false">' +
            '<button type="button" onclick="window.toggleFaq(this)" class="w-full px-6 py-4 flex items-center justify-between gap-4 text-left font-bold text-base cursor-pointer">' +
              '<span>' + f.q + '</span>' +
              '<span class="faq-plus text-2xl font-light text-[#DC2626] leading-none shrink-0">+</span>' +
            '</button>' +
            '<div class="faq-content">' +
              '<div class="faq-inner px-6 pb-5 text-sm muted leading-relaxed">' + f.a + '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    })();

    window.toggleFaq = function (btn) {
      var item = btn.closest('.faq-item');
      var open = item.getAttribute('data-open') === 'true';
      item.setAttribute('data-open', String(!open));
    };

    // Scroll Reveal & Count-up Stats
    (function () {
      var reveals = document.querySelectorAll('.reveal');
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
            var counters = entry.target.querySelectorAll('.count-up');
            counters.forEach(function (el) {
              if (el.dataset.done) return;
              el.dataset.done = '1';
              var target = parseInt(el.dataset.target, 10);
              var suffix = el.dataset.suffix || '';
              var current = 0;
              var step = Math.max(1, Math.ceil(target / 30));
              var timer = setInterval(function () {
                current += step;
                if (current >= target) {
                  el.textContent = target + suffix;
                  clearInterval(timer);
                } else {
                  el.textContent = current + suffix;
                }
              }, 30);
            });
          }
        });
      }, { threshold: 0.12 });

      reveals.forEach(function (el) { observer.observe(el); });
    })();

    // Backdrop & Escape Handlers
    document.getElementById('accountModal').addEventListener('click', function (e) {
      if (e.target === this) window.closeAccountModal();
    });
    document.getElementById('projectModal').addEventListener('click', function (e) {
      if (e.target === this) window.closeProjectModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        window.closeAccountModal();
        window.closeProjectModal();
        window.closeMenu();
      }
    });
    document.addEventListener('click', function (e) {
      if (!document.getElementById('siteHeader').contains(e.target)) {
        window.closeMenu();
      }
    });

    // Form Submit Confirmations
    document.getElementById('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var s = document.getElementById('accountStatus');
      s.textContent = 'Umeingia kikamilifu! Karibu tena.';
      s.classList.remove('hidden');
      this.reset();
    });

    document.getElementById('registerForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var s = document.getElementById('accountStatus');
      s.textContent = 'Hongera! Akaunti yako imeundwa kikamilifu.';
      s.classList.remove('hidden');
      this.reset();
    });

    document.getElementById('contactForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var s = document.getElementById('contactStatus');
      s.textContent = 'Asante! Ujumbe wako umepokelewa, tutawasiliana nawe hivi karibuni.';
      s.classList.remove('hidden');
      this.reset();
    });