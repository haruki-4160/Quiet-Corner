(function () {
  var STORAGE_KEY = 'quiet-corner-reports-v2';
  var VOTES_KEY = 'quiet-corner-report-votes-v1';

  var SEED_ITEMS = [
    {
      id: 'seed-1',
      type: 'improvement',
      category: 'Seating & Comfort',
      zone: 'Sofa & Beanbag Zone',
      priority: 'High impact',
      rating: 4,
      title: 'Add thicker lumbar cushions to the wooden lounge chairs',
      details: 'The beanbags and sofa are super relaxing, while the upright lounge chairs feel a bit firm when resting between classes.',
      author: 'Class Pilot Group',
      status: 'Resolved',
      votes: 14,
      createdAt: '2026-11-18T10:30:00.000Z',
      isSeed: true
    },
    {
      id: 'seed-2',
      type: 'complaint',
      category: 'Noise & Atmosphere',
      zone: 'Speaker & Lounge Wall',
      priority: 'Medium',
      rating: 3,
      title: 'Background music volume is slightly too loud around noon',
      details: 'During lunch break, the speaker volume makes it harder for students trying to unwind quietly. Lowering the default level or keeping calm instrumental playlists would help.',
      author: 'Anonymous',
      status: 'In Review',
      votes: 9,
      createdAt: '2026-11-24T12:15:00.000Z',
      isSeed: true
    },
    {
      id: 'seed-3',
      type: 'improvement',
      category: 'Plants & Cleanliness',
      zone: 'Window & Plant Corner',
      priority: 'Atmosphere',
      rating: 5,
      title: 'Place small trailing plants near the window sill and corner shelf',
      details: 'More indoor greenery makes the college relaxation room feel fresher and visually calmer between classes.',
      author: '2nd Year CS Students',
      status: 'Resolved',
      votes: 11,
      createdAt: '2026-11-26T15:40:00.000Z',
      isSeed: true
    },
    {
      id: 'seed-4',
      type: 'complaint',
      category: 'Charging & Amenities',
      zone: 'Coffee Table & Charging',
      priority: 'Urgent',
      rating: 3,
      title: 'Right-side wall power socket feels loose',
      details: 'Phone chargers slip out of the second outlet near the lounge table. Needs a tight socket or a surge-protected power strip.',
      author: 'Riya M.',
      status: 'Open',
      votes: 6,
      createdAt: '2026-12-01T09:20:00.000Z',
      isSeed: true
    }
  ];

  var PRIORITY_OPTIONS = {
    complaint: [
      { value: 'Low', label: 'Low — minor inconvenience' },
      { value: 'Medium', label: 'Medium — affects comfort' },
      { value: 'Urgent', label: 'Urgent — safety or broken item' }
    ],
    improvement: [
      { value: 'Comfort', label: 'Comfort — seating & rest' },
      { value: 'Amenities', label: 'Amenities — tea table & charging' },
      { value: 'Atmosphere', label: 'Atmosphere — light, air & calm' }
    ]
  };

  function cloneSeed() {
    return SEED_ITEMS.map(function (item) {
      return Object.assign({}, item);
    });
  }

  function loadItems() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneSeed();
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
    return cloneSeed();
  }

  function saveItems(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {}
  }

  function loadVotes() {
    try {
      var raw = localStorage.getItem(VOTES_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveVotes(votes) {
    try {
      localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
    } catch (e) {}
  }

  function formatDate(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return 'Recently';
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (e) {
      return 'Recently';
    }
  }

  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var section = document.querySelector('#report-feedback');
    if (!section) return;

    var items = loadItems();
    var userVotes = loadVotes();
    var currentType = 'complaint';
    var currentFilter = 'all';
    var currentSort = 'newest';
    var currentSearch = '';
    var selectedRating = 4;

    var form = section.querySelector('#rf-form');
    var typeButtons = section.querySelectorAll('[data-rf-type]');
    var categorySelect = section.querySelector('#rf-category');
    var zoneSelect = section.querySelector('#rf-zone');
    var prioritySelect = section.querySelector('#rf-priority');
    var priorityLabel = section.querySelector('#rf-priority-label');
    var titleInput = section.querySelector('#rf-title');
    var detailsInput = section.querySelector('#rf-details');
    var authorInput = section.querySelector('#rf-author');
    var anonCheckbox = section.querySelector('#rf-anon');
    var submitBtn = section.querySelector('#rf-submit');
    var resetFormBtn = section.querySelector('#rf-form-reset');
    var statusBanner = section.querySelector('#rf-form-status');
    var ratingButtons = section.querySelectorAll('[data-rf-rating]');
    var ratingCaption = section.querySelector('#rf-rating-caption');

    var statTotal = section.querySelector('#rf-stat-total');
    var statComplaints = section.querySelector('#rf-stat-complaints');
    var statImprovements = section.querySelector('#rf-stat-improvements');
    var statAvgRating = section.querySelector('#rf-stat-rating');

    var filterButtons = section.querySelectorAll('[data-rf-filter]');
    var searchInput = section.querySelector('#rf-search');
    var sortSelect = section.querySelector('#rf-sort');
    var listContainer = section.querySelector('#rf-list');
    var countCaption = section.querySelector('#rf-visible-count');
    var exportBtn = section.querySelector('#rf-export');
    var resetSeedBtn = section.querySelector('#rf-reset-demo');

    function setBanner(message, isError) {
      if (!statusBanner) return;
      statusBanner.textContent = message;
      statusBanner.hidden = !message;
      statusBanner.classList.toggle('is-error', Boolean(isError));
      statusBanner.classList.toggle('is-success', Boolean(message) && !isError);
    }

    function syncTypeUI() {
      var isComplaint = currentType === 'complaint';
      typeButtons.forEach(function (btn) {
        var active = btn.getAttribute('data-rf-type') === currentType;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      if (priorityLabel) {
        priorityLabel.textContent = isComplaint ? 'Urgency' : 'Relaxation area';
      }
      if (prioritySelect) {
        prioritySelect.innerHTML = '';
        PRIORITY_OPTIONS[currentType].forEach(function (opt) {
          var option = document.createElement('option');
          option.value = opt.value;
          option.textContent = opt.label;
          prioritySelect.appendChild(option);
        });
      }

      if (titleInput) {
        titleInput.placeholder = isComplaint
          ? 'e.g., Lounge lamp flickers or room feels noisy'
          : 'e.g., Add softer floor cushions or warm tea station';
      }
      if (detailsInput) {
        detailsInput.placeholder = isComplaint
          ? 'Describe what happened, where in Quiet Corner, and how it affects students...'
          : 'Share your suggestion and how it would make the room more relaxing and stress-free...';
      }
      if (submitBtn) {
        submitBtn.textContent = isComplaint ? 'Submit Complaint' : 'Submit Improvement';
      }
    }

    function syncRatingUI() {
      var labels = {
        1: '1 / 5 — Needs urgent care',
        2: '2 / 5 — Uncomfortable',
        3: '3 / 5 — Okay',
        4: '4 / 5 — Calm & comfortable',
        5: '5 / 5 — Peaceful & refreshing'
      };
      ratingButtons.forEach(function (btn) {
        var val = Number(btn.getAttribute('data-rf-rating'));
        var active = val <= selectedRating;
        btn.classList.toggle('is-filled', active);
        btn.setAttribute('aria-pressed', String(val === selectedRating));
      });
      if (ratingCaption) {
        ratingCaption.textContent = labels[selectedRating] || '';
      }
    }

    function syncAnonUI() {
      if (!authorInput || !anonCheckbox) return;
      authorInput.disabled = anonCheckbox.checked;
      if (anonCheckbox.checked) {
        authorInput.value = '';
        authorInput.placeholder = 'Posting anonymously';
      } else {
        authorInput.placeholder = 'Your name or class (optional)';
      }
    }

    function updateStats() {
      var total = items.length;
      var openComplaints = items.filter(function (i) {
        return i.type === 'complaint' && i.status !== 'Resolved';
      }).length;
      var improvements = items.filter(function (i) {
        return i.type === 'improvement';
      }).length;
      var rated = items.filter(function (i) {
        return typeof i.rating === 'number' && i.rating > 0;
      });
      var avg = rated.length
        ? (rated.reduce(function (sum, i) { return sum + i.rating; }, 0) / rated.length).toFixed(1)
        : '—';

      if (statTotal) statTotal.textContent = String(total);
      if (statComplaints) statComplaints.textContent = String(openComplaints);
      if (statImprovements) statImprovements.textContent = String(improvements);
      if (statAvgRating) statAvgRating.textContent = rated.length ? avg + ' / 5' : '—';

      filterButtons.forEach(function (btn) {
        var f = btn.getAttribute('data-rf-filter');
        var countSpan = btn.querySelector('.rf-filter-count');
        if (!countSpan) return;
        var count = items.filter(function (item) {
          if (f === 'all') return true;
          if (f === 'complaint' || f === 'improvement') return item.type === f;
          if (f === 'open') return item.status !== 'Resolved';
          if (f === 'resolved') return item.status === 'Resolved';
          return true;
        }).length;
        countSpan.textContent = String(count);
      });
    }

    function getFilteredItems() {
      var query = currentSearch.trim().toLowerCase();
      var list = items.filter(function (item) {
        if (currentFilter === 'complaint' && item.type !== 'complaint') return false;
        if (currentFilter === 'improvement' && item.type !== 'improvement') return false;
        if (currentFilter === 'open' && item.status === 'Resolved') return false;
        if (currentFilter === 'resolved' && item.status !== 'Resolved') return false;
        if (!query) return true;
        var haystack = [
          item.title,
          item.details,
          item.category,
          item.zone,
          item.author,
          item.status
        ].join(' ').toLowerCase();
        return haystack.indexOf(query) !== -1;
      });

      list.sort(function (a, b) {
        if (currentSort === 'top') {
          return (b.votes || 0) - (a.votes || 0);
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      return list;
    }

    function cycleStatus(id) {
      var order = ['Open', 'In Review', 'Resolved'];
      items = items.map(function (item) {
        if (item.id !== id) return item;
        var idx = order.indexOf(item.status);
        var nextStatus = order[(idx + 1) % order.length];
        return Object.assign({}, item, { status: nextStatus });
      });
      saveItems(items);
      render();
    }

    function toggleVote(id) {
      var voted = Boolean(userVotes[id]);
      userVotes[id] = !voted;
      items = items.map(function (item) {
        if (item.id !== id) return item;
        var nextVotes = Math.max(0, (item.votes || 0) + (voted ? -1 : 1));
        return Object.assign({}, item, { votes: nextVotes });
      });
      saveVotes(userVotes);
      saveItems(items);
      render();
    }

    function deleteItem(id) {
      items = items.filter(function (item) {
        return item.id !== id;
      });
      if (userVotes[id]) {
        delete userVotes[id];
        saveVotes(userVotes);
      }
      saveItems(items);
      render();
    }

    function renderList() {
      if (!listContainer) return;
      var visible = getFilteredItems();
      listContainer.innerHTML = '';

      if (countCaption) {
        countCaption.textContent = 'Showing ' + visible.length + ' of ' + items.length + ' entries';
      }

      if (!visible.length) {
        var empty = createEl('div', 'rf-empty');
        empty.appendChild(createEl('strong', '', 'No matching reports or suggestions'));
        empty.appendChild(
          createEl(
            'p',
            '',
            'Try clearing the search filter or submit a new complaint or improvement using the form.'
          )
        );
        listContainer.appendChild(empty);
        return;
      }

      visible.forEach(function (item) {
        var card = createEl('article', 'rf-item rf-item-' + item.type);

        var top = createEl('div', 'rf-item-top');
        var badges = createEl('div', 'rf-badges');

        var typeBadge = createEl(
          'span',
          'rf-badge rf-badge-' + item.type,
          item.type === 'complaint' ? 'Complaint' : 'Improvement'
        );
        badges.appendChild(typeBadge);

        var statusClass =
          item.status === 'Resolved'
            ? 'is-resolved'
            : item.status === 'In Review'
              ? 'is-review'
              : 'is-open';
        var statusBtn = createEl('button', 'rf-status-btn ' + statusClass, item.status);
        statusBtn.type = 'button';
        statusBtn.title = 'Click to update status (Open → In Review → Resolved)';
        statusBtn.setAttribute('aria-label', 'Status: ' + item.status + '. Click to cycle status.');
        statusBtn.addEventListener('click', function () {
          cycleStatus(item.id);
        });
        badges.appendChild(statusBtn);

        if (item.priority) {
          badges.appendChild(createEl('span', 'rf-tag', item.priority));
        }

        top.appendChild(badges);

        var voteBtn = createEl('button', 'rf-vote-btn' + (userVotes[item.id] ? ' is-voted' : ''));
        voteBtn.type = 'button';
        voteBtn.setAttribute('aria-pressed', String(Boolean(userVotes[item.id])));
        voteBtn.setAttribute('aria-label', 'Support this entry (' + (item.votes || 0) + ' votes)');
        voteBtn.appendChild(createEl('span', 'rf-vote-arrow', '▲'));
        voteBtn.appendChild(createEl('span', 'rf-vote-count', String(item.votes || 0)));
        voteBtn.addEventListener('click', function () {
          toggleVote(item.id);
        });
        top.appendChild(voteBtn);

        card.appendChild(top);
        card.appendChild(createEl('h3', 'rf-item-title', item.title));
        card.appendChild(createEl('p', 'rf-item-body', item.details));

        var meta = createEl('div', 'rf-item-meta');
        var metaLeft = createEl('div', 'rf-meta-left');
        metaLeft.appendChild(createEl('span', '', item.category));
        if (item.zone) {
          metaLeft.appendChild(createEl('span', 'rf-dot', '·'));
          metaLeft.appendChild(createEl('span', '', item.zone));
        }
        if (item.rating) {
          metaLeft.appendChild(createEl('span', 'rf-dot', '·'));
          metaLeft.appendChild(createEl('span', '', 'Comfort ' + item.rating + '/5'));
        }
        meta.appendChild(metaLeft);

        var metaRight = createEl('div', 'rf-meta-right');
        metaRight.appendChild(
          createEl('span', '', (item.author || 'Anonymous') + ' · ' + formatDate(item.createdAt))
        );

        var delBtn = createEl('button', 'rf-delete-btn', 'Remove');
        delBtn.type = 'button';
        delBtn.setAttribute('aria-label', 'Remove entry: ' + item.title);
        delBtn.addEventListener('click', function () {
          deleteItem(item.id);
        });
        metaRight.appendChild(delBtn);

        meta.appendChild(metaRight);
        card.appendChild(meta);
        listContainer.appendChild(card);
      });
    }

    function render() {
      updateStats();
      renderList();
    }

    typeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentType = btn.getAttribute('data-rf-type') || 'complaint';
        syncTypeUI();
        setBanner('', false);
      });
    });

    ratingButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedRating = Number(btn.getAttribute('data-rf-rating')) || 4;
        syncRatingUI();
      });
    });

    if (anonCheckbox) {
      anonCheckbox.addEventListener('change', syncAnonUI);
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentFilter = btn.getAttribute('data-rf-filter') || 'all';
        filterButtons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderList();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        currentSearch = searchInput.value;
        renderList();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        currentSort = sortSelect.value;
        renderList();
      });
    }

    if (resetFormBtn && form) {
      resetFormBtn.addEventListener('click', function () {
        form.reset();
        currentType = 'complaint';
        selectedRating = 4;
        syncTypeUI();
        syncRatingUI();
        syncAnonUI();
        setBanner('', false);
      });
    }

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var title = titleInput ? titleInput.value.trim() : '';
        var details = detailsInput ? detailsInput.value.trim() : '';

        if (!title || title.length < 3) {
          setBanner('Please add a short subject (at least 3 characters).', true);
          if (titleInput) titleInput.focus();
          return;
        }
        if (!details || details.length < 8) {
          setBanner('Please share a few details (at least 8 characters) so we can act on it.', true);
          if (detailsInput) detailsInput.focus();
          return;
        }

        var author =
          anonCheckbox && anonCheckbox.checked
            ? 'Anonymous'
            : (authorInput && authorInput.value.trim()) || 'Anonymous';

        var newItem = {
          id: 'rf-' + Date.now(),
          type: currentType,
          category: categorySelect ? categorySelect.value : 'Seating & Comfort',
          zone: zoneSelect ? zoneSelect.value : 'General Space',
          priority: prioritySelect ? prioritySelect.value : '',
          rating: selectedRating,
          title: title,
          details: details,
          author: author,
          status: 'Open',
          votes: 1,
          createdAt: new Date().toISOString(),
          isSeed: false
        };

        items.unshift(newItem);
        userVotes[newItem.id] = true;
        saveItems(items);
        saveVotes(userVotes);

        form.reset();
        selectedRating = 4;
        syncTypeUI();
        syncRatingUI();
        syncAnonUI();

        currentFilter = 'all';
        filterButtons.forEach(function (b) {
          var active = b.getAttribute('data-rf-filter') === 'all';
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        render();
        setBanner(
          newItem.type === 'complaint'
            ? 'Complaint logged in the Report section. Thank you for helping keep Quiet Corner peaceful.'
            : 'Improvement idea added to the Report section. Thank you for helping shape Quiet Corner!',
          false
        );
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var complaints = items.filter(function (i) { return i.type === 'complaint'; });
        var improvements = items.filter(function (i) { return i.type === 'improvement'; });
        var lines = [
          'QUIET CORNER — STUDENT REPORT & FEEDBACK SUMMARY',
          'Generated: ' + new Date().toLocaleString(),
          'Total entries: ' + items.length,
          'Complaints: ' + complaints.length + ' (' + complaints.filter(function (c) { return c.status !== 'Resolved'; }).length + ' open)',
          'Improvement suggestions: ' + improvements.length,
          '==================================================',
          ''
        ];
        items.forEach(function (item, idx) {
          lines.push(
            (idx + 1) + '. [' + item.type.toUpperCase() + ' | ' + item.status + '] ' + item.title
          );
          lines.push(
            '   Category: ' + item.category + ' | Zone: ' + item.zone + ' | Rating: ' + (item.rating || '-') + '/5 | Votes: ' + (item.votes || 0)
          );
          lines.push('   By: ' + item.author + ' (' + formatDate(item.createdAt) + ')');
          lines.push('   Details: ' + item.details);
          lines.push('');
        });

        var blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'quiet-corner-report.txt';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setBanner('Downloaded quiet-corner-report.txt summary.', false);
      });
    }

    if (resetSeedBtn) {
      resetSeedBtn.addEventListener('click', function () {
        items = cloneSeed();
        userVotes = {};
        saveItems(items);
        saveVotes(userVotes);
        render();
        setBanner('Restored sample student reports and suggestions.', false);
      });
    }

    syncTypeUI();
    syncRatingUI();
    syncAnonUI();
    render();
  });
})();
