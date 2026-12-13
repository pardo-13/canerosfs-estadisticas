(function () {
  'use strict';

  var defaults = window.CanerosDefaults;
  var scoring = window.CanerosScoring;
  var storage = window.CanerosStorage;
  var whatsapp = window.CanerosWhatsApp;

  var state = storage.loadState();

  var ui = {
    activeTab: 'matches',
    selectedMatchId: null,
    sortBy: 'totalPoints',
    sortDir: 'desc',
    editingPlayerId: null
  };

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function persist() {
    storage.saveState(state);
  }

  function showToast(message, type) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var colorClass = 'border-slate-200 bg-white text-slate-800';
    if (type === 'success') colorClass = 'border-emerald-200 bg-emerald-50 text-emerald-800';
    if (type === 'error') colorClass = 'border-rose-200 bg-rose-50 text-rose-800';
    if (type === 'warn') colorClass = 'border-amber-200 bg-amber-50 text-amber-800';

    var el = document.createElement('div');
    el.className = 'toast-enter pointer-events-auto px-3.5 py-2 rounded-lg border shadow-lg text-xs sm:text-sm font-semibold max-w-xs ' + colorClass;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }, 2400);
  }

  function getMatchById(matchId) {
    for (var i = 0; i < state.matches.length; i++) {
      if (state.matches[i].id === matchId) return state.matches[i];
    }
    return null;
  }

  function getPlayerById(playerId) {
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].id === playerId) return state.players[i];
    }
    return null;
  }

  function ensurePlayerMatchStats(match, playerId) {
    if (!match.statsByPlayer) match.statsByPlayer = {};
    if (!match.statsByPlayer[playerId]) {
      match.statsByPlayer[playerId] = defaults.createEmptyPlayerMatchStats();
    }
    return match.statsByPlayer[playerId];
  }

  function getSortedPlayers() {
    return state.players.slice().sort(function (a, b) {
      return (Number(a.dorsal) || 0) - (Number(b.dorsal) || 0);
    });
  }

  function updateNavHighlight() {
    document.querySelectorAll('.nav-tab-btn').forEach(function (btn) {
      var isActive = btn.getAttribute('data-tab') === ui.activeTab;
      btn.className = 'nav-tab-btn px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ' + (
        isActive
          ? 'bg-white text-sky-700 shadow-sm'
          : 'text-sky-100 hover:text-white hover:bg-white/15'
      );
    });

    document.querySelectorAll('.mobile-tab-btn').forEach(function (btn) {
      var isActive = btn.getAttribute('data-tab') === ui.activeTab;
      btn.className = 'mobile-tab-btn py-2 rounded-lg text-xs font-semibold text-center transition-colors ' + (
        isActive
          ? 'text-sky-700 bg-sky-50'
          : 'text-slate-500 hover:text-slate-800'
      );
    });
  }

  function render() {
    updateNavHighlight();
    var main = document.getElementById('app-main');
    if (!main) return;

    if (ui.activeTab === 'matches') {
      if (ui.selectedMatchId && getMatchById(ui.selectedMatchId)) {
        main.innerHTML = renderMatchDetail(getMatchById(ui.selectedMatchId));
      } else {
        ui.selectedMatchId = null;
        main.innerHTML = renderMatchesList();
      }
    } else if (ui.activeTab === 'standings') {
      main.innerHTML = renderStandings();
    } else if (ui.activeTab === 'roster') {
      main.innerHTML = renderRoster();
    } else if (ui.activeTab === 'settings') {
      main.innerHTML = renderSettings();
    }
  }

  /* ==================== PARTIDOS (CALENDARIO) ==================== */
  function renderMatchesList() {
    var html = '';
    html += '<section class="space-y-3">';

    html += '<div class="flex items-center justify-between gap-2">';
    html += '  <h1 class="text-lg sm:text-xl font-bold text-slate-900">Partidos 2026-2027</h1>';
    html += '  <button data-action="open-add-match" class="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-sky-700 text-xs sm:text-sm font-semibold border border-slate-200 shadow-sm">+ Partido extra</button>';
    html += '</div>';

    if (state.players.length === 0) {
      html += '<div class="card-surface rounded-xl p-4 flex items-center justify-between gap-3">';
      html += '  <span class="text-xs sm:text-sm text-slate-700">Añade primero tus jugadores en <strong>Plantilla</strong>.</span>';
      html += '  <button data-action="go-roster" class="px-3 py-2 rounded-lg bg-sky-600 text-white font-bold text-xs whitespace-nowrap">Ir a Plantilla</button>';
      html += '</div>';
    }

    html += '<div class="space-y-2">';
    state.matches.forEach(function (m) {
      var hasData = scoring.hasMatchData(m);

      html += '<div data-action="open-match" data-match-id="' + escapeHtml(m.id) + '" class="card-surface active:scale-[0.99] hover:border-sky-300 rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all">';
      html += '  <div class="min-w-0 space-y-0.5">';
      html += '    <div class="flex flex-wrap items-center gap-1.5 text-xs">';
      html += '      <span class="font-bold text-sky-700">' + escapeHtml(m.label) + '</span>';
      if (m.competition && m.competition !== 'Liga') {
        html += '      <span class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-semibold border border-sky-200">' + escapeHtml(m.competition) + '</span>';
      }
      html += '      <span class="text-slate-300">·</span>';
      html += '      <span class="text-slate-500">' + escapeHtml(whatsapp.formatDisplayDate(m.date)) + '</span>';
      html += '      <span class="text-slate-300">·</span>';
      html += '      <span class="text-slate-500">' + escapeHtml(m.venueType) + '</span>';
      html += '    </div>';
      html += '    <div class="font-bold text-sm sm:text-base text-slate-900 truncate">vs ' + escapeHtml(m.opponent) + '</div>';
      html += '    <div class="text-[11px] text-slate-400 truncate">' + escapeHtml(m.venue || 'Pabellón Malasmañanas') + '</div>';
      html += '  </div>';

      html += '  <div class="flex items-center gap-2 flex-shrink-0">';
      if (hasData) {
        html += '    <div class="text-xl font-extrabold tabular-nums text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg">' + (m.goalsFor || 0) + ' - ' + (m.goalsAgainst || 0) + '</div>';
      } else {
        html += '    <div class="text-xs font-semibold text-sky-700 px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200">Abrir</div>';
      }
      html += '    <div class="flex items-center" onclick="event.stopPropagation()">';
      html += '      <button data-action="edit-match-meta" data-match-id="' + escapeHtml(m.id) + '" title="Editar" class="p-2 rounded-lg text-slate-400 hover:text-slate-700">✎</button>';
      html += '      <button data-action="delete-match" data-match-id="' + escapeHtml(m.id) + '" title="Eliminar" class="p-2 rounded-lg text-slate-400 hover:text-rose-600">✕</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';

    html += '</section>';
    return html;
  }

  /* ==================== ACTA DEL PARTIDO (MÓVIL-FIRST) ==================== */
  function renderMatchDetail(match) {
    var players = getSortedPlayers();
    var convocados = players.filter(function (p) {
      return match.statsByPlayer && match.statsByPlayer[p.id] && match.statsByPlayer[p.id].played;
    });

    var isCleanSheet = convocados.length > 0 && Number(match.goalsAgainst) === 0;

    var html = '';
    html += '<section class="space-y-3">';

    // Top navigation & summary actions
    html += '<div class="flex items-center justify-between gap-2">';
    html += '  <button data-action="back-to-matches" class="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold border border-slate-200 shadow-sm">← Partidos</button>';
    html += '  <div class="flex items-center gap-1.5">';
    html += '    <button data-action="reset-match" data-match-id="' + escapeHtml(match.id) + '" class="px-2.5 py-2 rounded-lg bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold border border-slate-200 shadow-sm">Reiniciar</button>';
    html += '    <button data-action="preview-whatsapp" data-match-id="' + escapeHtml(match.id) + '" class="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 shadow-sm">Ver</button>';
    html += '    <button data-action="copy-whatsapp" data-match-id="' + escapeHtml(match.id) + '" class="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-sm">Copiar resumen</button>';
    html += '  </div>';
    html += '</div>';

    // Compact horizontal Scoreboard (mobile friendly!)
    html += '<div class="card-surface rounded-xl p-3.5 space-y-3">';
    html += '  <div class="flex items-center justify-between gap-2 text-xs">';
    html += '    <span class="font-bold text-sky-700">' + escapeHtml(match.label) + ' · ' + escapeHtml(match.competition || 'Liga') + '</span>';
    html += '    <span class="text-slate-500">' + escapeHtml(whatsapp.formatDisplayDate(match.date)) + ' · ' + escapeHtml(match.venueType) + '</span>';
    html += '  </div>';

    html += '  <div class="grid grid-cols-2 gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-200">';
    // Cañeros
    html += '    <div class="flex flex-col items-center gap-1.5">';
    html += '      <span class="text-xs font-extrabold text-sky-800 uppercase tracking-wide">Cañeros FS</span>';
    html += '      <div class="flex items-center gap-2">';
    html += '        <button data-action="score-delta" data-match-id="' + escapeHtml(match.id) + '" data-side="for" data-delta="-1" class="btn-counter bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-lg">-</button>';
    html += '        <span class="w-9 text-center text-3xl font-black tabular-nums text-slate-900">' + (match.goalsFor || 0) + '</span>';
    html += '        <button data-action="score-delta" data-match-id="' + escapeHtml(match.id) + '" data-side="for" data-delta="1" class="btn-counter bg-sky-600 hover:bg-sky-700 text-white border border-sky-600 text-lg">+</button>';
    html += '      </div>';
    html += '    </div>';
    // Rival
    html += '    <div class="flex flex-col items-center gap-1.5 border-l border-slate-200 pl-2">';
    html += '      <span class="text-xs font-bold text-slate-600 uppercase tracking-wide truncate max-w-full">' + escapeHtml(match.opponent) + '</span>';
    html += '      <div class="flex items-center gap-2">';
    html += '        <button data-action="score-delta" data-match-id="' + escapeHtml(match.id) + '" data-side="against" data-delta="-1" class="btn-counter bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-lg">-</button>';
    html += '        <span class="w-9 text-center text-3xl font-black tabular-nums text-slate-900">' + (match.goalsAgainst || 0) + '</span>';
    html += '        <button data-action="score-delta" data-match-id="' + escapeHtml(match.id) + '" data-side="against" data-delta="1" class="btn-counter bg-white hover:bg-rose-50 text-rose-600 border border-slate-300 text-lg">+</button>';
    html += '      </div>';
    html += '    </div>';
    html += '  </div>';

    if (isCleanSheet) {
      html += '  <div class="text-center text-xs font-semibold text-emerald-700">Portería a cero (+' + state.scoringRules.clean_sheet + ' pts)</div>';
    }
    html += '</div>';

    // Convocatoria
    html += '<div class="card-surface rounded-xl p-3.5 space-y-2.5">';
    html += '  <div class="flex items-center justify-between gap-2">';
    html += '    <span class="text-sm font-bold text-slate-900">Jugadores (' + convocados.length + '/' + players.length + ')</span>';
    html += '    <div class="flex items-center gap-1.5">';
    html += '      <button data-action="quick-add-player" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">+ Nuevo</button>';
    if (players.length > 0) {
      html += '      <button data-action="convocar-todos" data-match-id="' + escapeHtml(match.id) + '" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">Todos</button>';
      if (convocados.length > 0) {
        html += '      <button data-action="desconvocar-todos" data-match-id="' + escapeHtml(match.id) + '" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-500 border border-slate-200">Limpiar</button>';
      }
    }
    html += '    </div>';
    html += '  </div>';

    if (players.length === 0) {
      html += '  <p class="text-xs text-slate-500">Pulsa <strong>+ Nuevo</strong> para añadir jugadores al equipo.</p>';
    } else {
      html += '  <div class="flex flex-wrap gap-1.5">';
      players.forEach(function (p) {
        var st = match.statsByPlayer && match.statsByPlayer[p.id];
        var isPlayed = Boolean(st && st.played);
        html += '<button data-action="toggle-played" data-match-id="' + escapeHtml(match.id) + '" data-player-id="' + escapeHtml(p.id) + '" class="px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ' + (
          isPlayed
            ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
            : 'bg-white text-slate-600 border-slate-200'
        ) + '">#' + escapeHtml(p.dorsal) + ' ' + escapeHtml(p.name) + '</button>';
      });
      html += '  </div>';
    }
    html += '</div>';

    // Player cards (mobile-friendly counters)
    if (convocados.length > 0) {
      html += '<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">';
      convocados.forEach(function (player) {
        html += renderPlayerMatchCard(match, player);
      });
      html += '</div>';
    }

    html += '</section>';
    return html;
  }

  function renderPlayerMatchCard(match, player) {
    var rawStats = ensurePlayerMatchStats(match, player.id);
    var calc = scoring.calculatePlayerMatchPoints(player, match, rawStats, state.scoringRules);
    var pts = calc.total;
    var ptsClass = pts > 0 ? 'text-sky-700' : (pts < 0 ? 'text-rose-600' : 'text-slate-500');

    var summaryParts = whatsapp.getPlayerStatLabels(player, match, rawStats);

    var html = '';
    html += '<article class="card-surface rounded-xl p-3.5 space-y-3">';
    html += '  <div class="flex items-center justify-between gap-2">';
    html += '    <div class="min-w-0">';
    html += '      <div class="flex items-center gap-2">';
    html += '        <span class="text-xs font-bold text-sky-700 tabular-nums">#' + escapeHtml(player.dorsal) + '</span>';
    html += '        <h3 class="font-bold text-base text-slate-900 truncate">' + escapeHtml(player.name) + '</h3>';
    html += '      </div>';
    if (summaryParts.length > 0) {
      html += '      <div class="text-[11px] text-slate-500 mt-0.5 truncate">' + escapeHtml(summaryParts.join(', ')) + '</div>';
    }
    html += '    </div>';
    html += '    <div class="flex items-center gap-2 flex-shrink-0">';
    html += '      <button data-action="toggle-mvp" data-match-id="' + escapeHtml(match.id) + '" data-player-id="' + escapeHtml(player.id) + '" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ' + (
      rawStats.mvp
        ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
        : 'bg-white text-slate-500 border-slate-200'
    ) + '">MVP</button>';
    html += '      <span class="text-lg font-extrabold tabular-nums ' + ptsClass + '">' + scoring.formatPoints(pts) + '</span>';
    html += '    </div>';
    html += '  </div>';

    html += '  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">';
    defaults.STAT_FIELDS.forEach(function (field) {
      var val = Number(rawStats[field.key]) || 0;
      var activeCard = val > 0
        ? (field.tone === 'negative' ? 'border-rose-200 bg-rose-50/70' : 'border-sky-200 bg-sky-50/70')
        : 'border-slate-200 bg-slate-50/60';
      var valColor = val > 0
        ? (field.tone === 'negative' ? 'text-rose-600' : 'text-sky-700')
        : 'text-slate-400';

      html += '<div class="rounded-lg border p-2 flex flex-col gap-1.5 ' + activeCard + '">';
      html += '  <span class="text-xs font-semibold text-slate-700 truncate">' + escapeHtml(field.label) + '</span>';
      html += '  <div class="flex items-center justify-between gap-1">';
      html += '    <button data-action="stat-delta" data-match-id="' + escapeHtml(match.id) + '" data-player-id="' + escapeHtml(player.id) + '" data-stat="' + escapeHtml(field.key) + '" data-delta="-1" class="btn-counter !min-w-[36px] !min-h-[36px] bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-base">-</button>';
      html += '    <span class="font-extrabold text-sm tabular-nums ' + valColor + '">' + val + '</span>';
      html += '    <button data-action="stat-delta" data-match-id="' + escapeHtml(match.id) + '" data-player-id="' + escapeHtml(player.id) + '" data-stat="' + escapeHtml(field.key) + '" data-delta="1" class="btn-counter !min-w-[36px] !min-h-[36px] bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 text-base">+</button>';
      html += '  </div>';
      html += '</div>';
    });
    html += '  </div>';

    html += '</article>';
    return html;
  }

  /* ==================== CLASIFICACIÓN (MÓVIL + ESCRITORIO) ==================== */
  function renderStandings() {
    var rows = scoring.calculateSeasonStandings(state);

    var sorted = rows.slice().sort(function (a, b) {
      var valA, valB;
      if (ui.sortBy === 'name') {
        valA = a.player.name.toLowerCase();
        valB = b.player.name.toLowerCase();
        return ui.sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      if (ui.sortBy === 'dorsal') {
        valA = Number(a.player.dorsal) || 0;
        valB = Number(b.player.dorsal) || 0;
      } else {
        valA = Number(a[ui.sortBy]) || 0;
        valB = Number(b[ui.sortBy]) || 0;
      }
      if (valA !== valB) {
        return ui.sortDir === 'asc' ? valA - valB : valB - valA;
      }
      return b.totalPoints - a.totalPoints;
    });

    var sortOptions = [
      { key: 'totalPoints', label: 'Puntos Totales' },
      { key: 'avgPoints', label: 'Media por partido' },
      { key: 'goals', label: 'Goles' },
      { key: 'assists', label: 'Asistencias' },
      { key: 'shotsOnTarget', label: 'Tiros a puerta' },
      { key: 'dribbles', label: 'Regates' },
      { key: 'saves', label: 'Paradas' },
      { key: 'mvps', label: 'MVPs' },
      { key: 'totalCards', label: 'Tarjetas' }
    ];

    var html = '';
    html += '<section class="space-y-3">';
    html += '<div class="flex flex-wrap items-center justify-between gap-2">';
    html += '  <h1 class="text-lg sm:text-xl font-bold text-slate-900">Clasificación</h1>';
    html += '  <div class="flex items-center gap-1.5">';
    html += '    <button data-action="export-csv" class="px-3 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold shadow-sm">CSV</button>';
    html += '    <button data-action="export-json" class="px-3 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold shadow-sm">JSON</button>';
    html += '  </div>';
    html += '</div>';

    if (state.players.length === 0) {
      html += '<div class="card-surface rounded-xl p-8 text-center space-y-3">';
      html += '  <p class="text-sm text-slate-500">Añade jugadores en Plantilla para ver la clasificación.</p>';
      html += '  <button data-action="go-roster" class="px-4 py-2 rounded-lg bg-sky-600 text-white font-bold text-sm">Ir a Plantilla</button>';
      html += '</div>';
    } else {
      // Mobile sort bar + cards
      html += '<div class="md:hidden space-y-2.5">';
      html += '  <div class="flex items-center gap-2">';
      html += '    <label class="text-xs font-semibold text-slate-500 whitespace-nowrap">Ordenar por:</label>';
      html += '    <select data-action="mobile-sort-select" class="flex-1 rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800">';
      sortOptions.forEach(function (opt) {
        html += '      <option value="' + opt.key + '" ' + (ui.sortBy === opt.key ? 'selected' : '') + '>' + opt.label + '</option>';
      });
      html += '    </select>';
      html += '  </div>';

      sorted.forEach(function (r, idx) {
        var ptsColor = r.totalPoints > 0 ? 'text-sky-700' : (r.totalPoints < 0 ? 'text-rose-600' : 'text-slate-500');
        html += '<div data-action="open-player-detail" data-player-id="' + escapeHtml(r.player.id) + '" class="card-surface rounded-xl p-3.5 space-y-2 cursor-pointer">';
        html += '  <div class="flex items-center justify-between gap-2">';
        html += '    <div class="flex items-center gap-2 min-w-0">';
        html += '      <span class="w-6 text-xs font-bold text-slate-400 tabular-nums">#' + (idx + 1) + '</span>';
        html += '      <span class="text-xs font-bold text-sky-700 tabular-nums">#' + escapeHtml(r.player.dorsal) + '</span>';
        html += '      <span class="font-bold text-slate-900 truncate">' + escapeHtml(r.player.name) + '</span>';
        html += '    </div>';
        html += '    <div class="text-right flex-shrink-0">';
        html += '      <div class="text-lg font-extrabold tabular-nums ' + ptsColor + '">' + scoring.formatPoints(r.totalPoints) + ' pts</div>';
        html += '      <div class="text-[11px] text-slate-400 tabular-nums">' + r.matchesPlayed + ' PJ · Media ' + scoring.formatPoints(r.avgPoints) + '</div>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 pt-1.5 border-t border-slate-100">';
        html += '    <span>Goles: <strong>' + r.goals + '</strong></span>';
        html += '    <span>Asist: <strong>' + r.assists + '</strong></span>';
        html += '    <span>Tiros: <strong>' + r.shotsOnTarget + '</strong></span>';
        html += '    <span>Regates: <strong>' + r.dribbles + '</strong></span>';
        html += '    <span>Paradas: <strong>' + r.saves + '</strong></span>';
        html += '    <span>MVP: <strong class="text-amber-600">' + r.mvps + '</strong></span>';
        html += '    <span>Tarj: <strong>' + r.yellowCards + '/' + r.doubleYellows + '/' + r.redCards + '</strong></span>';
        html += '  </div>';
        html += '</div>';
      });
      html += '</div>';

      // Desktop table
      html += '<div class="hidden md:block card-surface rounded-xl overflow-hidden">';
      html += '  <div class="overflow-x-auto">';
      html += '    <table class="w-full text-left border-collapse">';
      html += '      <thead>';
      html += '        <tr class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">';
      html += '          <th class="py-3 px-3">#</th>';
      html += sortTh('dorsal', 'Dor.', 'text-center');
      html += sortTh('name', 'Jugador', 'text-left');
      html += sortTh('matchesPlayed', 'PJ', 'text-center');
      html += sortTh('totalPoints', 'Puntos', 'text-right');
      html += sortTh('avgPoints', 'Media', 'text-right');
      html += sortTh('goals', 'Goles', 'text-center');
      html += sortTh('assists', 'Asist.', 'text-center');
      html += sortTh('shotsOnTarget', 'Tiros P.', 'text-center');
      html += sortTh('dribbles', 'Regates', 'text-center');
      html += sortTh('saves', 'Paradas', 'text-center');
      html += sortTh('mvps', 'MVPs', 'text-center');
      html += sortTh('totalCards', 'Tarjetas', 'text-center');
      html += '        </tr>';
      html += '      </thead>';
      html += '      <tbody class="divide-y divide-slate-100 text-sm">';

      sorted.forEach(function (r, idx) {
        var ptsColor = r.totalPoints > 0 ? 'text-sky-700' : (r.totalPoints < 0 ? 'text-rose-600' : 'text-slate-500');

        html += '<tr data-action="open-player-detail" data-player-id="' + escapeHtml(r.player.id) + '" class="hover:bg-sky-50/50 cursor-pointer transition-colors">';
        html += '  <td class="py-2.5 px-3 tabular-nums text-slate-400 font-semibold">' + (idx + 1) + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-sky-700 font-bold">#' + escapeHtml(r.player.dorsal) + '</td>';
        html += '  <td class="py-2.5 px-3 font-semibold text-slate-900">' + escapeHtml(r.player.name) + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-slate-600">' + r.matchesPlayed + '</td>';
        html += '  <td class="py-2.5 px-3 text-right font-extrabold tabular-nums ' + ptsColor + '">' + scoring.formatPoints(r.totalPoints) + '</td>';
        html += '  <td class="py-2.5 px-3 text-right tabular-nums text-slate-600">' + scoring.formatPoints(r.avgPoints) + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums font-semibold text-slate-900">' + r.goals + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-slate-600">' + r.assists + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-slate-600">' + r.shotsOnTarget + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-slate-600">' + r.dribbles + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-slate-600">' + r.saves + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-amber-600 font-semibold">' + r.mvps + '</td>';
        html += '  <td class="py-2.5 px-2 text-center tabular-nums text-xs text-slate-600">' + r.yellowCards + '/' + r.doubleYellows + '/' + r.redCards + '</td>';
        html += '</tr>';
      });

      html += '      </tbody>';
      html += '    </table>';
      html += '  </div>';
      html += '</div>';
    }

    html += '</section>';
    return html;
  }

  function sortTh(key, label, alignClass) {
    var active = ui.sortBy === key;
    var arrow = active ? (ui.sortDir === 'desc' ? ' ▼' : ' ▲') : '';
    return '<th class="py-3 px-2 font-bold ' + alignClass + '"><button data-action="sort-table" data-sort="' + key + '" class="hover:text-sky-700 transition-colors ' + (active ? 'text-sky-700' : '') + '">' + escapeHtml(label) + arrow + '</button></th>';
  }

  /* ==================== PLANTILLA ==================== */
  function renderRoster() {
    var sorted = getSortedPlayers();
    var editing = ui.editingPlayerId ? getPlayerById(ui.editingPlayerId) : null;

    var html = '';
    html += '<section class="space-y-4">';
    html += '<div class="card-surface rounded-xl p-4">';
    html += '  <h1 class="text-lg sm:text-xl font-bold text-slate-900">Plantilla</h1>';
    html += '  <form id="roster-form" class="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">';
    html += '    <div class="sm:col-span-5">';
    html += '      <label class="block text-xs font-semibold text-slate-600 mb-1">Nombre / Apodo</label>';
    html += '      <input id="player-name-input" type="text" required maxlength="40" value="' + escapeHtml(editing ? editing.name : '') + '" placeholder="Ej: Darío" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-600" />';
    html += '    </div>';
    html += '    <div class="sm:col-span-2">';
    html += '      <label class="block text-xs font-semibold text-slate-600 mb-1">Dorsal</label>';
    html += '      <input id="player-dorsal-input" type="number" min="0" max="99" required value="' + escapeHtml(editing ? editing.dorsal : '') + '" placeholder="10" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-600" />';
    html += '    </div>';
    html += '    <div class="sm:col-span-5 flex gap-2">';
    html += '      <button type="submit" class="flex-1 px-3 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm">' + (editing ? 'Guardar' : '+ Añadir') + '</button>';
    if (editing) {
      html += '      <button type="button" data-action="cancel-edit-player" class="px-3 py-2.5 rounded-lg bg-slate-100 text-slate-700 text-sm">✕</button>';
    }
    html += '    </div>';
    html += '  </form>';
    html += '</div>';

    if (sorted.length === 0) {
      html += '<div class="card-surface rounded-xl p-8 text-center text-sm text-slate-500">No hay jugadores en la plantilla todavía.</div>';
    } else {
      html += '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">';
      sorted.forEach(function (p) {
        html += '<div class="card-surface rounded-xl p-3.5 flex items-center justify-between gap-3">';
        html += '  <div class="flex items-center gap-3 min-w-0">';
        html += '    <span class="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center font-bold text-sm text-sky-700 tabular-nums flex-shrink-0">#' + escapeHtml(p.dorsal) + '</span>';
        html += '    <div class="min-w-0">';
        html += '      <div class="font-semibold text-slate-900 truncate">' + escapeHtml(p.name) + '</div>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="flex items-center gap-1 flex-shrink-0">';
        html += '    <button data-action="edit-player" data-player-id="' + escapeHtml(p.id) + '" class="px-2.5 py-1.5 rounded text-xs font-medium text-slate-600 hover:text-sky-700 hover:bg-sky-50">Editar</button>';
        html += '    <button data-action="delete-player" data-player-id="' + escapeHtml(p.id) + '" class="px-2.5 py-1.5 rounded text-xs text-slate-400 hover:text-rose-600 hover:bg-rose-50">✕</button>';
        html += '  </div>';
        html += '</div>';
      });
      html += '</div>';
    }

    html += '</section>';
    return html;
  }

  /* ==================== PUNTOS Y BACKUP ==================== */
  function renderSettings() {
    var html = '';
    html += '<section class="space-y-4">';

    html += '<div class="flex flex-wrap items-center justify-between gap-2">';
    html += '  <h1 class="text-lg sm:text-xl font-bold text-slate-900">Puntuación OnzeGol y Backup</h1>';
    html += '  <button data-action="reset-rules" class="px-3 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold shadow-sm">Restaurar defecto</button>';
    html += '</div>';

    html += '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">';
    defaults.SCORING_RULE_METADATA.forEach(function (group) {
      html += '<div class="card-surface rounded-xl p-4 space-y-2">';
      html += '  <h2 class="text-xs font-bold uppercase tracking-wider text-sky-700">' + escapeHtml(group.group) + '</h2>';
      html += '  <div class="divide-y divide-slate-100">';
      group.items.forEach(function (item) {
        var val = state.scoringRules[item.key];
        html += '<div class="py-2 flex items-center justify-between gap-3">';
        html += '  <label for="rule-' + item.key + '" class="text-sm text-slate-700">' + escapeHtml(item.label) + '</label>';
        html += '  <input id="rule-' + item.key + '" type="number" step="' + item.step + '" data-action="update-rule" data-rule-key="' + item.key + '" value="' + val + '" class="w-20 text-right rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-sm font-bold tabular-nums text-slate-900 focus:outline-none focus:border-sky-600" />';
        html += '</div>';
      });
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';

    html += '<div class="card-surface rounded-xl p-4 space-y-3">';
    html += '  <h2 class="text-sm font-bold text-slate-900">Copia de Seguridad</h2>';
    html += '  <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">';
    html += '    <button data-action="export-json" class="px-3.5 py-2.5 rounded-lg bg-sky-600 text-white font-bold text-xs sm:text-sm">Exportar JSON</button>';
    html += '    <button data-action="trigger-import-json" class="px-3.5 py-2.5 rounded-lg bg-white text-slate-700 font-semibold text-xs sm:text-sm border border-slate-300">Importar JSON</button>';
    html += '    <button data-action="export-csv" class="px-3.5 py-2.5 rounded-lg bg-white text-slate-700 font-semibold text-xs sm:text-sm border border-slate-300">Exportar CSV</button>';
    html += '    <button data-action="reset-all-data" class="px-3.5 py-2.5 rounded-lg bg-white text-rose-600 font-semibold text-xs sm:text-sm border border-slate-200 sm:ml-auto">Reiniciar todo</button>';
    html += '  </div>';
    html += '</div>';

    html += '</section>';
    return html;
  }

  /* ==================== MODALES ==================== */
  function openModal(innerHtml) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = innerHtml;
    root.classList.remove('hidden');
  }

  function closeModal() {
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function openMatchMetaModal(matchId) {
    var existing = matchId ? getMatchById(matchId) : null;
    var nextNum = state.matches.length + 1;
    var labelVal = existing ? existing.label : 'Copa / PlayOff ' + nextNum;
    var compVal = existing ? existing.competition : 'Copa';
    var dateVal = existing ? existing.date : '';
    var oppVal = existing ? existing.opponent : '';
    var typeVal = existing ? existing.venueType : 'Casa';
    var venueVal = existing ? existing.venue : 'Pabellón Malasmañanas';

    var html = '';
    html += '<div class="card-surface w-full sm:max-w-md rounded-t-xl sm:rounded-xl p-5 space-y-4">';
    html += '  <div class="flex items-center justify-between">';
    html += '    <h3 class="text-base font-bold text-slate-900">' + (existing ? 'Editar Partido' : 'Añadir Partido Extra') + '</h3>';
    html += '    <button data-action="close-modal" class="text-slate-400 hover:text-slate-700">✕</button>';
    html += '  </div>';
    html += '  <form id="match-meta-form" data-match-id="' + escapeHtml(matchId || '') + '" class="space-y-3">';
    html += '    <div class="grid grid-cols-2 gap-2.5">';
    html += '      <div><label class="block text-xs text-slate-600 mb-1">Jornada</label><input id="mm-label" type="text" required value="' + escapeHtml(labelVal) + '" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600" /></div>';
    html += '      <div><label class="block text-xs text-slate-600 mb-1">Competición</label><select id="mm-comp" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900">';
    ['Liga', 'Copa', 'PlayOff', 'Amistoso'].forEach(function (c) {
      html += '<option value="' + c + '" ' + (compVal === c ? 'selected' : '') + '>' + c + '</option>';
    });
    html += '</select></div>';
    html += '    </div>';
    html += '    <div><label class="block text-xs text-slate-600 mb-1">Rival</label><input id="mm-opponent" type="text" required value="' + escapeHtml(oppVal) + '" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600" /></div>';
    html += '    <div class="grid grid-cols-2 gap-2.5">';
    html += '      <div><label class="block text-xs text-slate-600 mb-1">Fecha</label><input id="mm-date" type="date" value="' + escapeHtml(dateVal) + '" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900" /></div>';
    html += '      <div><label class="block text-xs text-slate-600 mb-1">Casa / Fuera</label><select id="mm-type" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900"><option value="Casa" ' + (typeVal === 'Casa' ? 'selected' : '') + '>Casa</option><option value="Fuera" ' + (typeVal === 'Fuera' ? 'selected' : '') + '>Fuera</option></select></div>';
    html += '    </div>';
    html += '    <div><label class="block text-xs text-slate-600 mb-1">Pabellón</label><input id="mm-venue" type="text" value="' + escapeHtml(venueVal) + '" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900" /></div>';
    html += '    <div class="flex justify-end gap-2 pt-2">';
    html += '      <button type="button" data-action="close-modal" class="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm">Cancelar</button>';
    html += '      <button type="submit" class="px-3.5 py-2 rounded-lg bg-sky-600 text-white font-bold text-sm">Guardar</button>';
    html += '    </div>';
    html += '  </form>';
    html += '</div>';
    openModal(html);
  }

  function openQuickAddPlayerModal() {
    var html = '';
    html += '<div class="card-surface w-full sm:max-w-sm rounded-t-xl sm:rounded-xl p-5 space-y-4">';
    html += '  <div class="flex items-center justify-between">';
    html += '    <h3 class="text-base font-bold text-slate-900">Nuevo Jugador</h3>';
    html += '    <button data-action="close-modal" class="text-slate-400 hover:text-slate-700">✕</button>';
    html += '  </div>';
    html += '  <form id="quick-player-form" class="space-y-3">';
    html += '    <div><label class="block text-xs text-slate-600 mb-1">Nombre / Apodo</label><input id="qp-name" type="text" required maxlength="40" class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600" /></div>';
    html += '    <div><label class="block text-xs text-slate-600 mb-1">Dorsal</label><input id="qp-dorsal" type="number" min="0" max="99" required class="w-full rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900" /></div>';
    html += '    <div class="flex justify-end gap-2 pt-2">';
    html += '      <button type="button" data-action="close-modal" class="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm">Cancelar</button>';
    html += '      <button type="submit" class="px-3.5 py-2 rounded-lg bg-sky-600 text-white font-bold text-sm">Añadir</button>';
    html += '    </div>';
    html += '  </form>';
    html += '</div>';
    openModal(html);
  }

  function openWhatsAppPreviewModal(matchId) {
    var match = getMatchById(matchId);
    if (!match) return;
    var text = whatsapp.formatMatchSummaryForWhatsApp(match, state.players, state.scoringRules);

    var html = '';
    html += '<div class="card-surface w-full sm:max-w-xl rounded-t-xl sm:rounded-xl p-5 space-y-3">';
    html += '  <div class="flex items-center justify-between">';
    html += '    <h3 class="text-base font-bold text-slate-900">Resumen WhatsApp / OnzeGol</h3>';
    html += '    <button data-action="close-modal" class="text-slate-400 hover:text-slate-700">✕</button>';
    html += '  </div>';
    html += '  <textarea id="wa-preview-textarea" rows="11" class="w-full rounded-lg bg-slate-50 border border-slate-300 p-3 text-xs sm:text-sm text-slate-800 font-mono focus:outline-none focus:border-sky-600">' + escapeHtml(text) + '</textarea>';
    html += '  <div class="flex justify-end gap-2">';
    html += '    <button data-action="close-modal" class="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm">Cerrar</button>';
    html += '    <button data-action="copy-whatsapp-from-modal" class="px-3.5 py-2 rounded-lg bg-sky-600 text-white font-bold text-sm">Copiar texto</button>';
    html += '  </div>';
    html += '</div>';
    openModal(html);
  }

  function openPlayerSeasonModal(playerId) {
    var rows = scoring.calculateSeasonStandings(state);
    var row = rows.find(function (r) { return r.player.id === playerId; });
    if (!row) return;

    var html = '';
    html += '<div class="card-surface w-full sm:max-w-md rounded-t-xl sm:rounded-xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">';
    html += '  <div class="flex items-center justify-between">';
    html += '    <div>';
    html += '      <h3 class="text-base font-bold text-slate-900">#' + escapeHtml(row.player.dorsal) + ' ' + escapeHtml(row.player.name) + '</h3>';
    html += '    </div>';
    html += '    <button data-action="close-modal" class="text-slate-400 hover:text-slate-700">✕</button>';
    html += '  </div>';
    html += '  <div class="grid grid-cols-3 gap-2 text-center">';
    html += '    <div class="bg-sky-50 border border-sky-200 rounded-lg p-2"><div class="text-[11px] text-sky-700">Puntos</div><div class="text-lg font-extrabold text-sky-700 tabular-nums">' + scoring.formatPoints(row.totalPoints) + '</div></div>';
    html += '    <div class="bg-slate-50 border border-slate-200 rounded-lg p-2"><div class="text-[11px] text-slate-500">Media</div><div class="text-lg font-extrabold text-slate-900 tabular-nums">' + scoring.formatPoints(row.avgPoints) + '</div></div>';
    html += '    <div class="bg-slate-50 border border-slate-200 rounded-lg p-2"><div class="text-[11px] text-slate-500">PJ</div><div class="text-lg font-extrabold text-slate-900 tabular-nums">' + row.matchesPlayed + '</div></div>';
    html += '  </div>';
    html += '  <div class="space-y-1.5">';
    html += '    <div class="text-xs font-semibold text-slate-500">Partidos jugados</div>';
    if (row.matchHistory.length === 0) {
      html += '    <p class="text-xs text-slate-400">Sin partidos todavía.</p>';
    } else {
      row.matchHistory.forEach(function (mh) {
        html += '<div class="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">';
        html += '  <span class="text-slate-700">' + escapeHtml(mh.label) + ' vs ' + escapeHtml(mh.opponent) + '</span>';
        html += '  <span class="font-bold tabular-nums ' + (mh.points >= 0 ? 'text-sky-700' : 'text-rose-600') + '">' + scoring.formatPoints(mh.points) + ' pts</span>';
        html += '</div>';
      });
    }
    html += '  </div>';
    html += '</div>';
    openModal(html);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  /* ==================== EVENTOS ==================== */
  document.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      ui.activeTab = tabBtn.getAttribute('data-tab');
      if (ui.activeTab !== 'matches') ui.selectedMatchId = null;
      render();
      return;
    }

    var actionEl = e.target.closest('[data-action]');
    if (!actionEl) {
      if (e.target.id === 'modal-root') closeModal();
      return;
    }

    var action = actionEl.getAttribute('data-action');
    var matchId = actionEl.getAttribute('data-match-id');
    var playerId = actionEl.getAttribute('data-player-id');

    switch (action) {
      case 'close-modal':
        closeModal();
        break;

      case 'go-roster':
        ui.activeTab = 'roster';
        render();
        break;

      case 'open-match':
        ui.selectedMatchId = matchId;
        ui.activeTab = 'matches';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;

      case 'back-to-matches':
        ui.selectedMatchId = null;
        render();
        break;

      case 'open-add-match':
        openMatchMetaModal(null);
        break;

      case 'edit-match-meta':
        openMatchMetaModal(matchId);
        break;

      case 'delete-match': {
        var mDel = getMatchById(matchId);
        if (!mDel) break;
        if (window.confirm('¿Eliminar "' + mDel.label + ' vs ' + mDel.opponent + '"?')) {
          state.matches = state.matches.filter(function (m) { return m.id !== matchId; });
          if (ui.selectedMatchId === matchId) ui.selectedMatchId = null;
          persist();
          render();
          showToast('Partido eliminado', 'warn');
        }
        break;
      }

      case 'reset-match': {
        var mReset = getMatchById(matchId);
        if (!mReset) break;
        if (window.confirm('¿Reiniciar totalmente "' + mReset.label + '" (marcador a 0 y estadísticas vacías)?')) {
          mReset.goalsFor = 0;
          mReset.goalsAgainst = 0;
          mReset.statsByPlayer = {};
          persist();
          render();
          showToast('Partido reiniciado', 'warn');
        }
        break;
      }

      case 'score-delta': {
        var mScore = getMatchById(matchId);
        if (!mScore) break;
        var side = actionEl.getAttribute('data-side');
        var delta = Number(actionEl.getAttribute('data-delta'));
        if (side === 'for') {
          mScore.goalsFor = Math.max(0, (Number(mScore.goalsFor) || 0) + delta);
        } else {
          mScore.goalsAgainst = Math.max(0, (Number(mScore.goalsAgainst) || 0) + delta);
        }
        persist();
        render();
        break;
      }

      case 'toggle-played': {
        var mPlay = getMatchById(matchId);
        if (!mPlay) break;
        var pStats = ensurePlayerMatchStats(mPlay, playerId);
        pStats.played = !pStats.played;
        persist();
        render();
        break;
      }

      case 'convocar-todos': {
        var mAll = getMatchById(matchId);
        if (!mAll) break;
        state.players.forEach(function (p) {
          ensurePlayerMatchStats(mAll, p.id).played = true;
        });
        persist();
        render();
        break;
      }

      case 'desconvocar-todos': {
        var mNone = getMatchById(matchId);
        if (!mNone) break;
        state.players.forEach(function (p) {
          if (mNone.statsByPlayer && mNone.statsByPlayer[p.id]) {
            mNone.statsByPlayer[p.id].played = false;
          }
        });
        persist();
        render();
        break;
      }

      case 'quick-add-player':
        openQuickAddPlayerModal();
        break;

      case 'toggle-mvp': {
        var mMvp = getMatchById(matchId);
        if (!mMvp) break;
        var stMvp = ensurePlayerMatchStats(mMvp, playerId);
        stMvp.mvp = !stMvp.mvp;
        if (stMvp.mvp) stMvp.played = true;
        persist();
        render();
        break;
      }

      case 'stat-delta': {
        var mAct = getMatchById(matchId);
        if (!mAct) break;
        var statKey = actionEl.getAttribute('data-stat');
        var step = Number(actionEl.getAttribute('data-delta'));
        var stAct = ensurePlayerMatchStats(mAct, playerId);
        var prev = Number(stAct[statKey]) || 0;
        var next = Math.max(0, prev + step);
        if (next === prev) break;
        stAct[statKey] = next;
        if (next > 0) {
          stAct.played = true;
        }
        if (statKey === 'goals') {
          mAct.goalsFor = Math.max(0, (Number(mAct.goalsFor) || 0) + (next - prev));
        }
        persist();
        render();
        break;
      }

      case 'copy-whatsapp': {
        var mWa = getMatchById(matchId);
        if (!mWa) break;
        var text = whatsapp.formatMatchSummaryForWhatsApp(mWa, state.players, state.scoringRules);
        copyTextToClipboard(text).then(function (ok) {
          if (ok) showToast('Resumen copiado', 'success');
          else openWhatsAppPreviewModal(matchId);
        });
        break;
      }

      case 'preview-whatsapp':
        openWhatsAppPreviewModal(matchId);
        break;

      case 'copy-whatsapp-from-modal': {
        var ta = document.getElementById('wa-preview-textarea');
        if (!ta) break;
        copyTextToClipboard(ta.value).then(function (ok) {
          if (ok) {
            showToast('Resumen copiado', 'success');
            closeModal();
          } else {
            ta.select();
          }
        });
        break;
      }

      case 'sort-table': {
        var key = actionEl.getAttribute('data-sort');
        if (ui.sortBy === key) {
          ui.sortDir = ui.sortDir === 'desc' ? 'asc' : 'desc';
        } else {
          ui.sortBy = key;
          ui.sortDir = (key === 'name' || key === 'dorsal') ? 'asc' : 'desc';
        }
        render();
        break;
      }

      case 'open-player-detail':
        openPlayerSeasonModal(playerId);
        break;

      case 'edit-player':
        ui.editingPlayerId = playerId;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;

      case 'cancel-edit-player':
        ui.editingPlayerId = null;
        render();
        break;

      case 'delete-player': {
        var plDel = getPlayerById(playerId);
        if (!plDel) break;
        if (window.confirm('¿Eliminar a "' + plDel.name + '" de la plantilla?')) {
          state.players = state.players.filter(function (p) { return p.id !== playerId; });
          state.matches.forEach(function (m) {
            if (m.statsByPlayer && m.statsByPlayer[playerId]) {
              delete m.statsByPlayer[playerId];
            }
          });
          if (ui.editingPlayerId === playerId) ui.editingPlayerId = null;
          persist();
          render();
          showToast('Jugador eliminado', 'warn');
        }
        break;
      }

      case 'reset-rules':
        if (window.confirm('¿Restaurar las reglas por defecto?')) {
          state.scoringRules = Object.assign({}, defaults.DEFAULT_SCORING_RULES);
          persist();
          render();
          showToast('Reglas restauradas', 'success');
        }
        break;

      case 'export-json':
        storage.downloadBackupJSON(state);
        showToast('Backup JSON descargado', 'success');
        break;

      case 'export-csv':
        storage.downloadStandingsCSV(state);
        showToast('CSV descargado', 'success');
        break;

      case 'trigger-import-json': {
        var input = document.getElementById('json-import-input');
        if (input) {
          input.value = '';
          input.click();
        }
        break;
      }

      case 'reset-all-data':
        if (window.confirm('¿Borrar todos los datos y volver al inicio?')) {
          state = defaults.createInitialState();
          ui.selectedMatchId = null;
          ui.editingPlayerId = null;
          persist();
          render();
          showToast('Datos reiniciados', 'warn');
        }
        break;
    }
  });

  document.addEventListener('change', function (e) {
    var target = e.target;

    if (target.id === 'json-import-input' && target.files && target.files[0]) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var imported = storage.parseImportedJSON(ev.target.result);
          if (window.confirm('Se importarán ' + imported.players.length + ' jugadores y ' + imported.matches.length + ' partidos. ¿Continuar?')) {
            state = imported;
            ui.selectedMatchId = null;
            ui.editingPlayerId = null;
            persist();
            render();
            showToast('Backup importado', 'success');
          }
        } catch (err) {
          showToast(err.message || 'Error al importar JSON', 'error');
        }
      };
      reader.readAsText(target.files[0], 'UTF-8');
      return;
    }

    if (target.getAttribute('data-action') === 'mobile-sort-select') {
      ui.sortBy = target.value;
      ui.sortDir = 'desc';
      render();
      return;
    }

    if (target.getAttribute('data-action') === 'update-rule') {
      var key = target.getAttribute('data-rule-key');
      var val = Number(target.value);
      if (isNaN(val)) {
        target.value = state.scoringRules[key];
        return;
      }
      state.scoringRules[key] = val;
      persist();
      showToast('Puntuación actualizada', 'success');
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;

    if (form.id === 'roster-form') {
      e.preventDefault();
      var name = document.getElementById('player-name-input').value.trim();
      var dorsalRaw = document.getElementById('player-dorsal-input').value;
      var dorsal = Number(dorsalRaw);
      if (!name || dorsalRaw === '' || isNaN(dorsal)) return;

      if (ui.editingPlayerId) {
        var existing = getPlayerById(ui.editingPlayerId);
        if (existing) {
          existing.name = name;
          existing.dorsal = dorsal;
          showToast('Jugador actualizado', 'success');
        }
        ui.editingPlayerId = null;
      } else {
        state.players.push({
          id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          name: name,
          dorsal: dorsal
        });
        showToast('Jugador añadido', 'success');
      }

      persist();
      render();
      return;
    }

    if (form.id === 'quick-player-form') {
      e.preventDefault();
      var qName = document.getElementById('qp-name').value.trim();
      var qDorsal = Number(document.getElementById('qp-dorsal').value);
      if (!qName || isNaN(qDorsal)) return;

      var newId = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      state.players.push({ id: newId, name: qName, dorsal: qDorsal });

      if (ui.selectedMatchId) {
        var mCurrent = getMatchById(ui.selectedMatchId);
        if (mCurrent) ensurePlayerMatchStats(mCurrent, newId).played = true;
      }

      persist();
      closeModal();
      render();
      showToast(qName + ' añadido', 'success');
      return;
    }

    if (form.id === 'match-meta-form') {
      e.preventDefault();
      var editId = form.getAttribute('data-match-id');
      var label = document.getElementById('mm-label').value.trim();
      var competition = document.getElementById('mm-comp').value;
      var opponent = document.getElementById('mm-opponent').value.trim();
      var date = document.getElementById('mm-date').value;
      var venueType = document.getElementById('mm-type').value;
      var venue = document.getElementById('mm-venue').value.trim() || 'Pabellón Malasmañanas';
      if (!label || !opponent) return;

      if (editId) {
        var mEdit = getMatchById(editId);
        if (mEdit) {
          mEdit.label = label;
          mEdit.competition = competition;
          mEdit.opponent = opponent;
          mEdit.date = date;
          mEdit.venueType = venueType;
          mEdit.venue = venue;
          showToast('Partido actualizado', 'success');
        }
      } else {
        state.matches.push({
          id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          round: state.matches.length + 1,
          label: label,
          competition: competition,
          date: date,
          opponent: opponent,
          venueType: venueType,
          venue: venue,
          goalsFor: 0,
          goalsAgainst: 0,
          statsByPlayer: {}
        });
        showToast('Partido añadido', 'success');
      }

      persist();
      closeModal();
      render();
    }
  });

  document.getElementById('brand-home-btn').addEventListener('click', function () {
    ui.activeTab = 'matches';
    ui.selectedMatchId = null;
    render();
  });

  document.getElementById('header-export-csv-btn').addEventListener('click', function () {
    storage.downloadStandingsCSV(state);
    showToast('CSV descargado', 'success');
  });

  document.getElementById('header-export-json-btn').addEventListener('click', function () {
    storage.downloadBackupJSON(state);
    showToast('Backup JSON descargado', 'success');
  });

  render();
})();
