import { isDemoAdminSignedIn, signOutDemoAdmin } from '../services/demo-auth.js';
import { isDemoDataEnabled, loadDemoData, saveDemoData, resetDemoData } from '../services/demo-store.js';

const content = document.querySelector('#dashboard-content');
const disabled = document.querySelector('#dashboard-disabled');
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0);
const dateLabel = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat('en-IN', options).format(new Date(`${value}T12:00:00`));
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const slug = (value = '') => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-');

const STAT_ORDER_KEY = 'rally-admin-stat-order';
const PANEL_ORDER_KEY = 'rally-admin-panel-order';
const DEFAULT_PANEL_ORDER = [
  'members-section',
  'sports-section',
  'memberships-section',
  'events-section',
  'payments-section',
  'attendance-section',
];

function readOrder(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrder(key, order) {
  try {
    localStorage.setItem(key, JSON.stringify(order));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly.
  }
}

function clearSavedLayout() {
  try {
    localStorage.removeItem(STAT_ORDER_KEY);
    localStorage.removeItem(PANEL_ORDER_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
}

if (!isDemoDataEnabled()) {
  if (disabled) disabled.hidden = false;
} else if (!isDemoAdminSignedIn()) {
  window.location.replace('login.html');
} else {
  content.hidden = false;
  let data = loadDemoData();
  const statGrid = document.querySelector('#stat-cards');
  const contentGrid = document.querySelector('.admin-content-grid');
  const membersTable = document.querySelector('#members-table');
  const search = document.querySelector('#member-search');
  const statusFilter = document.querySelector('#member-status');
  const dialog = document.querySelector('#member-dialog');
  const form = document.querySelector('#member-form');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let initialAnimationDone = false;
  let toastTimer;

  function notify(message, warning = false) {
    let toast = document.querySelector('.admin-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'admin-toast';
      toast.setAttribute('role', 'status');
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.style.background = warning ? '#765316' : '';
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
  }

  function persist(message) {
    if (saveDemoData(data)) notify(message);
    else notify('Change applied for this page only; browser storage is unavailable.', true);
    render();
  }

  function flipMove(container, moveFn) {
    const items = [...container.children];
    const firstRects = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
    moveFn();
    if (prefersReducedMotion.matches) return;
    const afterItems = [...container.children];
    afterItems.forEach((el) => {
      const first = firstRects.get(el);
      if (!first) return;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    });
    // Force reflow before animating to the resting position.
    void container.offsetHeight;
    afterItems.forEach((el) => {
      if (!el.style.transform) return;
      el.style.transition = 'transform .34s cubic-bezier(.22, 1, .36, 1)';
      el.style.transform = '';
      window.setTimeout(() => {
        el.style.transition = '';
      }, 360);
    });
  }

  function animateCounters() {
    if (prefersReducedMotion.matches || initialAnimationDone) return;
    const targets = statGrid.querySelectorAll('strong[data-count-value]');
    const duration = 640;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      targets.forEach((el) => {
        const end = Number(el.dataset.countValue || 0);
        const current = Math.round(end * eased);
        el.textContent = el.dataset.countFormat === 'money' ? money(current) : String(current);
      });
      if (progress < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }

  function animateBars(container, selector) {
    const bars = container.querySelectorAll(selector);
    if (!bars.length) return;
    if (prefersReducedMotion.matches || initialAnimationDone) {
      bars.forEach((bar) => { bar.style.width = bar.dataset.targetWidth; });
      return;
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        bars.forEach((bar) => { bar.style.width = bar.dataset.targetWidth; });
      });
    });
  }

  function renderStats() {
    const active = data.members.filter((member) => member.status === 'Active').length;
    const upcoming = data.events.filter((event) => event.date >= new Date().toISOString().slice(0, 10)).length;
    const revenue = data.payments.filter((payment) => payment.status === 'Paid').reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const pending = data.payments.filter((payment) => ['Pending', 'Overdue'].includes(payment.status)).length;
    const definitions = [
      { key: 'total-members', accent: 1, label: 'Total members', value: data.members.length, format: 'number', icon: 'bi-people' },
      { key: 'active-members', accent: 2, label: 'Active members', value: active, format: 'number', icon: 'bi-person-check' },
      { key: 'total-coaches', accent: 3, label: 'Total coaches', value: data.coaches.length, format: 'number', icon: 'bi-person-video3' },
      { key: 'upcoming-events', accent: 4, label: 'Upcoming events', value: upcoming, format: 'number', icon: 'bi-calendar-event' },
      { key: 'total-revenue', accent: 5, label: 'Total revenue', value: revenue, format: 'money', icon: 'bi-currency-rupee' },
      { key: 'pending-payments', accent: 6, label: 'Pending payments', value: pending, format: 'number', icon: 'bi-hourglass-split' },
    ];
    const savedOrder = readOrder(STAT_ORDER_KEY);
    const orderRank = new Map(savedOrder.map((key, index) => [key, index]));
    const ordered = definitions.slice().sort((a, b) => (orderRank.get(a.key) ?? 99) - (orderRank.get(b.key) ?? 99));

    statGrid.innerHTML = ordered.map((card, index) => {
      const formatted = card.format === 'money' ? money(card.value) : String(card.value);
      const display = !initialAnimationDone && !prefersReducedMotion.matches ? (card.format === 'money' ? money(0) : '0') : formatted;
      return `<article class="admin-stat stat-accent-${card.accent}" data-stat-key="${card.key}" draggable="true" tabindex="0" style="--stagger-index:${index}" title="Drag to reorder card">
        <div class="admin-stat-top"><span>${card.label}</span><span class="admin-stat-icon"><i class="bi ${card.icon}" aria-hidden="true"></i></span></div>
        <strong data-count-value="${card.value}" data-count-format="${card.format}">${display}</strong>
        <div class="admin-stat-foot"><small>Demo records</small><span class="stat-drag-grip" aria-hidden="true"><i class="bi bi-grip-horizontal"></i></span></div>
      </article>`;
    }).join('');
    animateCounters();
  }

  function renderRecentMembers() {
    const recent = data.members.slice().sort((a, b) => b.joined.localeCompare(a.joined)).slice(0, 5);
    document.querySelector('#recent-members').innerHTML = recent.length ? recent.map((member, index) => `<article class="admin-list-item" style="--stagger-index:${index}"><span class="date-tile"><strong>${escapeHTML(member.name.slice(0, 1).toUpperCase())}</strong><span>${escapeHTML(member.id)}</span></span><span class="list-copy"><strong>${escapeHTML(member.name)}</strong><small>${escapeHTML(member.plan)} · ${escapeHTML(member.sport)} · ${escapeHTML(member.email)}</small></span><span class="schedule-time">${dateLabel(member.joined)}</span></article>`).join('') : '<p>No demo registrations yet.</p>';
  }

  function renderMembers() {
    const query = search.value.trim().toLowerCase();
    const status = statusFilter.value;
    const filtered = data.members.filter((member) => (status === 'all' || member.status === status)
      && `${member.name} ${member.email} ${member.id}`.toLowerCase().includes(query));
    membersTable.innerHTML = filtered.length ? filtered.map((member, index) => `
      <tr style="--stagger-index:${Math.min(index, 10)}">
        <td><span class="member-cell"><span class="member-avatar" aria-hidden="true">${escapeHTML(member.name.slice(0, 1).toUpperCase())}</span><span class="member-meta"><strong>${escapeHTML(member.name)}</strong><small>${escapeHTML(member.email)} · ${escapeHTML(member.id)}</small></span></span></td>
        <td>${escapeHTML(member.sport)}</td><td>${escapeHTML(member.plan)}</td>
        <td><span class="status-pill status-${slug(member.status)}">${escapeHTML(member.status)}</span></td>
        <td>${dateLabel(member.joined)}</td>
        <td><span class="row-actions"><button class="icon-button" type="button" data-edit-member="${escapeHTML(member.id)}" aria-label="Edit ${escapeHTML(member.name)}"><i class="bi bi-pencil"></i></button><button class="icon-button danger" type="button" data-delete-member="${escapeHTML(member.id)}" aria-label="Delete ${escapeHTML(member.name)}"><i class="bi bi-trash3"></i></button></span></td>
      </tr>`).join('') : '<tr><td colspan="6">No members match those filters.</td></tr>';
    document.querySelector('#member-count').textContent = `Showing ${filtered.length} of ${data.members.length} demo members`;
  }

  function renderSports() {
    const counts = Object.groupBy ? Object.groupBy(data.members, (member) => member.sport) : data.members.reduce((result, member) => { (result[member.sport] ||= []).push(member); return result; }, {});
    const sports = data.sports.map((sport) => ({ ...sport, members: (counts[sport.name] || []).length }));
    const max = Math.max(1, ...sports.map((sport) => sport.members));
    const chartEl = document.querySelector('#sports-chart');
    chartEl.innerHTML = sports.map((sport, index) => {
      const width = `${Math.max(4, sport.members / max * 100)}%`;
      const initialWidth = !initialAnimationDone && !prefersReducedMotion.matches ? '0%' : width;
      return `<div class="sport-bar-row" style="--stagger-index:${index}"><span>${escapeHTML(sport.name)}</span><span class="sport-bar-track"><span class="sport-bar" data-target-width="${width}" style="width:${initialWidth}"></span></span><strong>${sport.members}</strong></div>`;
    }).join('') || '<p>No sport activity data yet.</p>';
    animateBars(chartEl, '.sport-bar');
  }

  function renderPlans() {
    const plans = data.plans.map((plan) => ({ ...plan, members: data.members.filter((member) => member.plan === plan.name).length }));
    const max = Math.max(1, ...plans.map((plan) => plan.members));
    const planEl = document.querySelector('#plan-overview');
    planEl.innerHTML = plans.map((plan, index) => {
      const width = `${Math.max(4, plan.members / max * 100)}%`;
      const initialWidth = !initialAnimationDone && !prefersReducedMotion.matches ? '0%' : width;
      return `<div class="plan-row" style="--stagger-index:${index}"><strong>${escapeHTML(plan.name)}</strong><span>${plan.members} members · ${money(plan.price)}/${escapeHTML(plan.period)}</span><span class="plan-meter"><span data-target-width="${width}" style="width:${initialWidth}"></span></span></div>`;
    }).join('') || '<p>No membership plan data yet.</p>';
    animateBars(planEl, '.plan-meter span');
  }

  function renderEvents() {
    const upcoming = data.events.filter((event) => event.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date));
    document.querySelector('#events-list').innerHTML = upcoming.length ? upcoming.map((event, index) => {
      const d = new Date(`${event.date}T12:00:00`);
      return `<article class="admin-list-item" style="--stagger-index:${index}"><span class="date-tile"><strong>${d.getDate()}</strong><span>${d.toLocaleDateString('en-IN', { month: 'short' })}</span></span><span class="list-copy"><strong>${escapeHTML(event.title)}</strong><small>${escapeHTML(event.sport)} · ${escapeHTML(event.venue)} · ${Number(event.registrations)} registered</small></span><span class="schedule-time">${escapeHTML(event.time)}</span></article>`;
    }).join('') : '<p>No upcoming demo events.</p>';
    document.querySelector('#schedule-list').innerHTML = data.schedules.map((session, index) => `<article class="schedule-item" style="--stagger-index:${index}"><span><strong>${escapeHTML(session.sport)}</strong><small>${escapeHTML(session.day)} · ${escapeHTML(session.venue)} · Coach ${escapeHTML(session.coach)}</small></span><span class="schedule-time">${escapeHTML(session.time)}</span></article>`).join('');
  }

  function renderPayments() {
    document.querySelector('#payments-table').innerHTML = data.payments.slice().sort((a, b) => b.date.localeCompare(a.date)).map((payment, index) => `<tr style="--stagger-index:${Math.min(index, 10)}"><td><span class="member-cell"><strong>${escapeHTML(payment.member)}</strong><small>${escapeHTML(payment.id)}</small></span></td><td>${dateLabel(payment.date)}</td><td>${escapeHTML(payment.method)}</td><td>${money(payment.amount)}</td><td><span class="status-pill status-${slug(payment.status)}">${escapeHTML(payment.status)}</span></td></tr>`).join('') || '<tr><td colspan="5">No payment records.</td></tr>';
  }

  function renderAttendance() {
    document.querySelector('#attendance-list').innerHTML = data.attendance.map((record, index) => `<article class="attendance-item" style="--stagger-index:${index}"><span class="list-copy"><strong>${escapeHTML(record.member)} · ${escapeHTML(record.activity)}</strong><small>${escapeHTML(record.time)} · ${dateLabel(record.date, { weekday: 'short', day: 'numeric', month: 'short' })}</small></span><span class="status-pill status-${slug(record.status)}">${escapeHTML(record.status)}</span><button class="icon-button" type="button" data-toggle-attendance="${escapeHTML(record.id)}" aria-label="Update ${escapeHTML(record.member)} attendance"><i class="bi bi-arrow-repeat"></i></button></article>`).join('') || '<p>No attendance records.</p>';
  }

  function render() {
    if (initialAnimationDone) content.classList.add('dash-settled');
    renderStats();
    renderRecentMembers();
    renderMembers();
    renderSports();
    renderPlans();
    renderEvents();
    renderPayments();
    renderAttendance();
    initialAnimationDone = true;
  }

  function openMember(member = null) {
    document.querySelector('#member-dialog-title').textContent = member ? 'Edit member' : 'Add a member';
    const field = (name) => form.elements.namedItem(name);
    const sportSelect = field('sport');
    sportSelect.innerHTML = [...new Set(data.sports.map((sport) => sport.name))].map((sport) => `<option>${escapeHTML(sport)}</option>`).join('');
    form.reset();
    field('id').value = member?.id || '';
    for (const field of ['name', 'email', 'phone', 'sport', 'plan', 'status']) {
      if (member && member[field] != null) form.elements.namedItem(field).value = member[field];
    }
    dialog.showModal();
    form.elements.namedItem('name').focus();
  }

  function applyPanelOrder(order) {
    if (!contentGrid) return;
    const panels = new Map([...contentGrid.children].map((panel) => [panel.id, panel]));
    order.forEach((id) => {
      const panel = panels.get(id);
      if (panel) contentGrid.appendChild(panel);
    });
  }

  function setupMoveableStats() {
    if (!statGrid) return;
    let draggedCard = null;
    let initialOrder = '';

    statGrid.addEventListener('dragstart', (event) => {
      const card = event.target.closest('.admin-stat');
      if (!card) return;
      draggedCard = card;
      initialOrder = [...statGrid.children].map((el) => el.dataset.statKey).join(',');
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
      card.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', card.dataset.statKey || '');
      }
    });

    statGrid.addEventListener('dragover', (event) => {
      if (!draggedCard) return;
      event.preventDefault();
      const target = event.target.closest('.admin-stat');
      statGrid.querySelectorAll('.is-drag-over').forEach((el) => {
        if (el !== target) el.classList.remove('is-drag-over');
      });
      if (!target || target === draggedCard) return;
      target.classList.add('is-drag-over');
      const rect = target.getBoundingClientRect();
      const insertAfter = event.clientX > rect.left + rect.width / 2;
      flipMove(statGrid, () => {
        statGrid.insertBefore(draggedCard, insertAfter ? target.nextSibling : target);
      });
    });

    statGrid.addEventListener('drop', (event) => {
      if (!draggedCard) return;
      event.preventDefault();
    });

    statGrid.addEventListener('dragend', () => {
      if (!draggedCard) return;
      draggedCard.classList.remove('is-dragging');
      statGrid.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
      const nextOrder = [...statGrid.children].map((el) => el.dataset.statKey);
      if (nextOrder.join(',') !== initialOrder) {
        saveOrder(STAT_ORDER_KEY, nextOrder);
        notify('Stat card layout updated.');
      }
      draggedCard = null;
    });

    statGrid.addEventListener('keydown', (event) => {
      const card = event.target.closest('.admin-stat');
      if (!card || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const sibling = event.key === 'ArrowLeft' ? card.previousElementSibling : card.nextElementSibling;
      if (!sibling) return;
      event.preventDefault();
      flipMove(statGrid, () => {
        statGrid.insertBefore(card, event.key === 'ArrowLeft' ? sibling : sibling.nextSibling);
      });
      card.focus();
      saveOrder(STAT_ORDER_KEY, [...statGrid.children].map((el) => el.dataset.statKey));
    });
  }

  function setupMoveablePanels() {
    if (!contentGrid) return;
    const saved = readOrder(PANEL_ORDER_KEY);
    if (saved.length) applyPanelOrder(saved);

    [...contentGrid.children].forEach((panel, index) => {
      panel.style.setProperty('--stagger-index', String(index));
      const heading = panel.querySelector('.admin-panel-heading');
      if (!heading || heading.querySelector('.panel-drag-handle')) return;
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'panel-drag-handle';
      handle.title = 'Drag to move panel';
      handle.setAttribute('aria-label', `Move ${heading.querySelector('h2')?.textContent || 'panel'}`);
      handle.innerHTML = '<i class="bi bi-grip-vertical" aria-hidden="true"></i>';

      const trailing = heading.lastElementChild;
      if (trailing && !trailing.contains(heading.querySelector('h2'))) {
        const tools = document.createElement('span');
        tools.className = 'panel-heading-tools';
        heading.replaceChild(tools, trailing);
        tools.append(trailing, handle);
      } else {
        heading.append(handle);
      }
    });

    let draggedPanel = null;
    let initialOrder = '';

    contentGrid.addEventListener('pointerdown', (event) => {
      const handle = event.target.closest('.panel-drag-handle');
      if (!handle) return;
      const panel = handle.closest('.admin-panel');
      if (panel) panel.draggable = true;
    });

    document.addEventListener('pointerup', () => {
      contentGrid.querySelectorAll('.admin-panel[draggable="true"]').forEach((panel) => {
        if (!panel.classList.contains('is-dragging')) panel.draggable = false;
      });
    });

    contentGrid.addEventListener('dragstart', (event) => {
      const panel = event.target.closest('.admin-panel');
      if (!panel || panel.parentElement !== contentGrid) return;
      draggedPanel = panel;
      initialOrder = [...contentGrid.children].map((el) => el.id).join(',');
      panel.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', panel.id);
      }
    });

    contentGrid.addEventListener('dragover', (event) => {
      if (!draggedPanel) return;
      event.preventDefault();
      const target = event.target.closest('.admin-panel');
      contentGrid.querySelectorAll('.is-drag-over').forEach((el) => {
        if (el !== target) el.classList.remove('is-drag-over');
      });
      if (!target || target === draggedPanel || target.parentElement !== contentGrid) return;
      target.classList.add('is-drag-over');
      const rect = target.getBoundingClientRect();
      const insertAfter = event.clientY > rect.top + rect.height / 2;
      flipMove(contentGrid, () => {
        contentGrid.insertBefore(draggedPanel, insertAfter ? target.nextSibling : target);
      });
    });

    contentGrid.addEventListener('drop', (event) => {
      if (!draggedPanel) return;
      event.preventDefault();
    });

    contentGrid.addEventListener('dragend', () => {
      if (!draggedPanel) return;
      draggedPanel.classList.remove('is-dragging');
      draggedPanel.draggable = false;
      contentGrid.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
      const nextOrder = [...contentGrid.children].map((el) => el.id);
      if (nextOrder.join(',') !== initialOrder) {
        saveOrder(PANEL_ORDER_KEY, nextOrder);
        notify('Dashboard panel layout saved.');
      }
      draggedPanel = null;
    });

    contentGrid.addEventListener('keydown', (event) => {
      const handle = event.target.closest('.panel-drag-handle');
      if (!handle || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      const panel = handle.closest('.admin-panel');
      const sibling = event.key === 'ArrowUp' ? panel?.previousElementSibling : panel?.nextElementSibling;
      if (!panel || !sibling) return;
      event.preventDefault();
      flipMove(contentGrid, () => {
        contentGrid.insertBefore(panel, event.key === 'ArrowUp' ? sibling : sibling.nextSibling);
      });
      handle.focus();
      saveOrder(PANEL_ORDER_KEY, [...contentGrid.children].map((el) => el.id));
    });
  }

  function setupCardSpotlightAndTilt() {
    if (prefersReducedMotion.matches || !window.matchMedia('(pointer: fine)').matches) return;

    const resetCard = (card) => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    };

    const bindTilt = (container, selector, maxTilt = 4.5) => {
      if (!container) return;
      container.addEventListener('pointermove', (event) => {
        const card = event.target.closest(selector);
        if (!card || card.classList.contains('is-dragging')) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.setProperty('--tilt-x', `${((0.5 - py) * maxTilt * 2).toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${((px - 0.5) * maxTilt * 2).toFixed(2)}deg`);
      });

      container.addEventListener('pointerout', (event) => {
        const card = event.target.closest(selector);
        if (!card || card.contains(event.relatedTarget)) return;
        resetCard(card);
      });
    };

    bindTilt(statGrid, '.admin-stat', 4.5);
    bindTilt(document.querySelector('#recent-members'), '.admin-list-item', 3.5);

    contentGrid?.addEventListener('pointermove', (event) => {
      const panel = event.target.closest('.admin-panel');
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((event.clientX - rect.left) / rect.width) * 100;
      const py = ((event.clientY - rect.top) / rect.height) * 100;
      panel.style.setProperty('--mx', `${px.toFixed(1)}%`);
      panel.style.setProperty('--my', `${py.toFixed(1)}%`);
    });
  }

  document.querySelector('#add-member-button').addEventListener('click', () => openMember());
  document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
  document.querySelector('#cancel-dialog').addEventListener('click', () => dialog.close());
  document.querySelector('#logout-button').addEventListener('click', () => {
    signOutDemoAdmin();
    window.location.assign('login.html');
  });
  document.querySelector('#reset-demo-button').addEventListener('click', () => {
    if (!window.confirm('Reset all demo changes and restore the original sample records?')) return;
    data = resetDemoData();
    clearSavedLayout();
    flipMove(contentGrid, () => applyPanelOrder(DEFAULT_PANEL_ORDER));
    notify('Demo records and card layout restored to their original values.');
    render();
  });
  document.querySelector('#member-search').addEventListener('input', renderMembers);
  document.querySelector('#member-status').addEventListener('change', renderMembers);

  membersTable.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit-member]');
    if (edit) {
      const member = data.members.find((item) => item.id === edit.dataset.editMember);
      if (member) openMember(member);
      return;
    }
    const remove = event.target.closest('[data-delete-member]');
    if (!remove) return;
    const member = data.members.find((item) => item.id === remove.dataset.deleteMember);
    if (!member || !window.confirm(`Delete demo member ${member.name}? This also removes their demo attendance and payments.`)) return;
    data.members = data.members.filter((item) => item.id !== member.id);
    data.payments = data.payments.filter((item) => item.memberId !== member.id);
    data.attendance = data.attendance.filter((item) => item.memberId !== member.id);
    persist('Demo member removed.');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    const existing = values.id && data.members.find((member) => member.id === values.id);
    if (!existing && data.members.some((member) => member.email.toLowerCase() === values.email.trim().toLowerCase())) {
      notify('A demo member with this email already exists.', true);
      form.elements.namedItem('email').focus();
      return;
    }
    const member = { ...values, name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(), joined: existing?.joined || new Date().toISOString().slice(0, 10) };
    if (existing) data.members = data.members.map((item) => item.id === existing.id ? member : item);
    else {
      member.id = `M-${Date.now().toString().slice(-6)}`;
      data.members.unshift(member);
    }
    dialog.close();
    persist(existing ? 'Demo member updated.' : 'Demo member added.');
  });

  document.querySelector('#attendance-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-toggle-attendance]');
    if (!button) return;
    const row = data.attendance.find((item) => item.id === button.dataset.toggleAttendance);
    if (!row) return;
    row.status = row.status === 'Present' ? 'Absent' : 'Present';
    persist(`${row.member} marked ${row.status.toLowerCase()} for this demo session.`);
  });

  const navLinks = [...document.querySelectorAll('.admin-section-nav a[href^="#"]')];
  const setActiveSectionLink = (id) => {
    navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
  };
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const id = link.getAttribute('href')?.slice(1);
      if (id) setActiveSectionLink(id);
    });
  });
  const dashboardSections = navLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && dashboardSections.length) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.find((entry) => entry.isIntersecting);
      if (visible) setActiveSectionLink(visible.target.id);
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
    dashboardSections.forEach((section) => observer.observe(section));
  }

  setupMoveableStats();
  setupMoveablePanels();
  setupCardSpotlightAndTilt();
  render();
}
