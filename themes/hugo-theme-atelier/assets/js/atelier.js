(function () {
  // 1. Manual Light / Dark Scheme Toggle
  const schemeBtn = document.getElementById('atelier-scheme-toggle');
  if (schemeBtn) {
    schemeBtn.addEventListener('click', () => {
      const cur = document.documentElement.dataset.scheme;
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = cur === 'dark' || (!cur && prefersDark);
      const next = isDark ? 'light' : 'dark';
      document.documentElement.dataset.scheme = next;
      try {
        localStorage.setItem('atelier_scheme', next);
      } catch {}
    });
  }

  // 2. Fluid Sliding Hover Highlight
  if (document.documentElement.dataset.hover !== 'false') {
    document.querySelectorAll('.hover-list').forEach((list) => {
      const pill = list.querySelector(':scope > .hover-highlight');
      if (!pill) return;
      const items = list.querySelectorAll('.hover-item');

      const moveTo = (el) => {
        const lr = list.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        pill.style.width = `${er.width}px`;
        pill.style.height = `${er.height}px`;
        pill.style.transform = `translate(${er.left - lr.left}px, ${er.top - lr.top}px)`;
        pill.style.opacity = '1';
      };

      items.forEach((item) => {
        item.addEventListener('mouseenter', () => moveTo(item));
        item.addEventListener('focus', () => moveTo(item));
      });

      list.addEventListener('mouseleave', () => {
        pill.style.opacity = '0';
      });
    });
  }

  // 3. Copy Email Pill
  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email');
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const tmp = document.createElement('input');
        tmp.value = email;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
      }
      const label = btn.querySelector('.pill-label');
      const prev = label ? label.textContent : '';
      btn.classList.add('copied');
      if (label) label.textContent = '已复制邮箱';
      setTimeout(() => {
        btn.classList.remove('copied');
        if (label) label.textContent = prev;
      }, 1600);
    });
  });

  // 4. Code Block Copy Buttons
  document.querySelectorAll('.prose pre').forEach((pre) => {
    if (pre.querySelector('.code-copy-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = '复制';
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code');
      const text = code ? code.innerText : pre.innerText;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = '已复制';
      } catch {
        btn.textContent = '失败';
      }
      setTimeout(() => { btn.textContent = '复制'; }, 1400);
    });
    pre.appendChild(btn);
  });

  // 5. Auto Multi-Photo Gallery Grouping (runs before Lightbox binds)
  if (document.documentElement.dataset.gallery !== 'false') {
    const layout = document.documentElement.dataset.galleryLayout || 'grid';
    const prose = document.querySelector('.prose');
    if (prose) {
      const isImageOnlyNode = (node) => {
        if (!node || node.nodeType !== 1) return false;
        const tag = node.tagName.toLowerCase();
        if (tag === 'img') return true;
        if (!['p', 'div', 'figure'].includes(tag)) return false;
        if (
          node.hasAttribute('data-studio-layout') ||
          node.classList.contains('studio-img-box') ||
          node.classList.contains('studio-img-grid-wrap') ||
          node.classList.contains('studio-img-grid') ||
          node.classList.contains('atelier-gallery') ||
          node.classList.contains('atelier-gallery-filmstrip-wrap')
        ) {
          return false;
        }
        const imgs = node.querySelectorAll('img');
        if (imgs.length === 0) return false;
        const clone = node.cloneNode(true);
        clone.querySelectorAll('img, br, figcaption').forEach((el) => el.remove());
        return clone.textContent.trim() === '';
      };

      const children = Array.from(prose.children);
      let i = 0;
      while (i < children.length) {
        if (!isImageOnlyNode(children[i])) {
          i++;
          continue;
        }
        const groupNodes = [];
        const groupImgs = [];
        let j = i;
        while (j < children.length && isImageOnlyNode(children[j])) {
          groupNodes.push(children[j]);
          const found = children[j].tagName.toLowerCase() === 'img'
            ? [children[j]]
            : Array.from(children[j].querySelectorAll('img'));
          groupImgs.push(...found);
          j++;
        }

        if (groupImgs.length >= 2) {
          const gallery = document.createElement('div');
          gallery.className = `atelier-gallery layout-${layout}`;
          gallery.setAttribute('data-count', String(groupImgs.length));

          groupImgs.forEach((img) => {
            const fig = document.createElement('figure');
            fig.className = 'atelier-gallery-item';
            const clonedImg = img.cloneNode(true);
            clonedImg.removeAttribute('width');
            clonedImg.removeAttribute('height');
            clonedImg.removeAttribute('style');
            clonedImg.loading = 'lazy';
            fig.appendChild(clonedImg);
            gallery.appendChild(fig);
          });

          const firstNode = groupNodes[0];
          if (layout === 'filmstrip') {
            const wrap = document.createElement('div');
            wrap.className = 'atelier-gallery-filmstrip-wrap';
            const prevBtn = document.createElement('button');
            prevBtn.type = 'button';
            prevBtn.className = 'filmstrip-btn prev';
            prevBtn.setAttribute('aria-label', '上一组');
            prevBtn.textContent = '‹';
            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'filmstrip-btn next';
            nextBtn.setAttribute('aria-label', '下一组');
            nextBtn.textContent = '›';
            prevBtn.addEventListener('click', () => gallery.scrollBy({ left: -320, behavior: 'smooth' }));
            nextBtn.addEventListener('click', () => gallery.scrollBy({ left: 320, behavior: 'smooth' }));
            wrap.appendChild(prevBtn);
            wrap.appendChild(gallery);
            wrap.appendChild(nextBtn);
            prose.insertBefore(wrap, firstNode);
          } else {
            prose.insertBefore(gallery, firstNode);
          }

          groupNodes.forEach((n) => n.remove());
        }
        i = j;
      }
    }
  }

  // 6. Upgraded Multi-Image Gallery Lightbox
  if (document.documentElement.dataset.lightbox !== 'false') {
    const imgs = Array.from(document.querySelectorAll('.prose img'));
    if (imgs.length > 0) {
      let currentIdx = 0;
      let touchStartX = 0;

      const overlay = document.createElement('div');
      overlay.className = 'atelier-lightbox';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'lb-btn lb-close';
      closeBtn.setAttribute('aria-label', '关闭预览');
      closeBtn.textContent = '×';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'lb-btn lb-prev';
      prevBtn.setAttribute('aria-label', '上一张');
      prevBtn.textContent = '‹';

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'lb-btn lb-next';
      nextBtn.setAttribute('aria-label', '下一张');
      nextBtn.textContent = '›';

      const stage = document.createElement('div');
      stage.className = 'atelier-lightbox-stage';
      const bigImg = document.createElement('img');
      stage.appendChild(bigImg);

      const footer = document.createElement('div');
      footer.className = 'lb-footer';
      const captionEl = document.createElement('span');
      const counterEl = document.createElement('span');
      counterEl.className = 'lb-counter';
      footer.appendChild(captionEl);
      footer.appendChild(counterEl);

      overlay.appendChild(closeBtn);
      overlay.appendChild(prevBtn);
      overlay.appendChild(stage);
      overlay.appendChild(nextBtn);
      overlay.appendChild(footer);
      document.body.appendChild(overlay);

      const render = () => {
        const target = imgs[currentIdx];
        if (!target) return;
        bigImg.src = target.currentSrc || target.src;
        bigImg.alt = target.alt || '';
        const alt = (target.alt || '').trim();
        captionEl.textContent = alt && !/^图片\d*$/.test(alt) ? alt : '';
        captionEl.style.display = captionEl.textContent ? 'inline' : 'none';
        counterEl.textContent = `${currentIdx + 1} / ${imgs.length}`;
        const multi = imgs.length > 1;
        prevBtn.classList.toggle('hidden', !multi);
        nextBtn.classList.toggle('hidden', !multi);
      };

      const openAt = (idx) => {
        currentIdx = (idx + imgs.length) % imgs.length;
        render();
        overlay.classList.add('open');
      };

      const close = () => {
        overlay.classList.remove('open');
        bigImg.removeAttribute('src');
      };

      const step = (delta) => {
        if (imgs.length <= 1) return;
        currentIdx = (currentIdx + delta + imgs.length) % imgs.length;
        render();
      };

      closeBtn.addEventListener('click', (e) => { e.stopPropagation(); close(); });
      prevBtn.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
      nextBtn.addEventListener('click', (e) => { e.stopPropagation(); step(1); });
      stage.addEventListener('click', (e) => e.stopPropagation());
      footer.addEventListener('click', (e) => e.stopPropagation());
      overlay.addEventListener('click', close);

      overlay.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches?.[0]?.screenX || 0;
      }, { passive: true });
      overlay.addEventListener('touchend', (e) => {
        const dx = (e.changedTouches?.[0]?.screenX || 0) - touchStartX;
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      }, { passive: true });

      window.addEventListener('keydown', (e) => {
        if (!overlay.classList.contains('open')) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
      });

      imgs.forEach((img, idx) => {
        img.addEventListener('click', () => openAt(idx));
      });
    }
  }

  // 7. Instant Client-Side Archive Search
  const searchInput = document.getElementById('atelier-archive-search');
  if (searchInput) {
    const statusEl = document.getElementById('atelier-search-status');
    const jsonUrl = searchInput.getAttribute('data-json') || '/archives/index.json';
    const rows = Array.from(document.querySelectorAll('[data-search-row]'));
    const yearGroups = Array.from(document.querySelectorAll('.year-group'));
    let indexCache = null;

    const loadIndex = async () => {
      if (indexCache) return indexCache;
      try {
        const res = await fetch(jsonUrl);
        if (res.ok) indexCache = await res.json();
      } catch {}
      return indexCache || [];
    };

    const applyFilter = async () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        rows.forEach((r) => r.classList.remove('hidden-by-search'));
        yearGroups.forEach((g) => g.classList.remove('hidden-by-search'));
        if (statusEl) statusEl.textContent = '';
        return;
      }
      const data = await loadIndex();
      const matched = new Set();
      data.forEach((item) => {
        const hay = `${item.title || ''} ${item.summary || ''} ${(item.tags || []).join(' ')} ${(item.categories || []).join(' ')}`.toLowerCase();
        if (hay.includes(q)) matched.add(item.permalink);
      });
      let count = 0;
      rows.forEach((r) => {
        const href = r.getAttribute('data-permalink') || '';
        const text = (r.textContent || '').toLowerCase();
        const hit = matched.size > 0 ? matched.has(href) : text.includes(q);
        r.classList.toggle('hidden-by-search', !hit);
        if (hit) count++;
      });
      yearGroups.forEach((g) => {
        const anyVisible = g.querySelector('[data-search-row]:not(.hidden-by-search)');
        g.classList.toggle('hidden-by-search', !anyVisible);
      });
      if (statusEl) {
        statusEl.textContent = count > 0 ? `找到 ${count} 篇匹配文章` : `未找到与 “${searchInput.value.trim()}” 相关的文章`;
      }
    };

    searchInput.addEventListener('input', applyFilter);
  }
})();
