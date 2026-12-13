(function (global) {
  'use strict';

  var STORAGE_KEY = 'caneros_fs_fantasy_v1';
  var defaults = global.CanerosDefaults || (typeof require !== 'undefined' ? require('./defaults.js') : null);
  var scoring = global.CanerosScoring || (typeof require !== 'undefined' ? require('./scoring.js') : null);

  function normalizeState(raw) {
    var base = defaults.createInitialState();
    if (!raw || typeof raw !== 'object') return base;

    var source = raw.data && typeof raw.data === 'object' ? raw.data : raw;

    var hasExistingPlayers = Array.isArray(source.players) && source.players.length > 0;
    var shouldPreloadRoster = !hasExistingPlayers && (!source.version || Number(source.version) < 4);

    var players = shouldPreloadRoster
      ? JSON.parse(JSON.stringify(defaults.PRELOADED_PLAYERS))
      : (Array.isArray(source.players) ? source.players.map(function (p, idx) {
          return {
            id: p && p.id ? String(p.id) : 'p_' + Date.now() + '_' + idx,
            name: p && p.name ? String(p.name).trim() : 'Jugador ' + (idx + 1),
            dorsal: p && p.dorsal !== undefined && p.dorsal !== null && p.dorsal !== '' ? Number(p.dorsal) : idx + 1
          };
        }) : []);

    if (!source.version || Number(source.version) < 6) {
      var guillermo = null;
      for (var gIdx = 0; gIdx < players.length; gIdx++) {
        if (players[gIdx].id === 'p_guillermo' || players[gIdx].name.toLowerCase() === 'guillermo') {
          guillermo = players[gIdx];
          break;
        }
      }
      if (guillermo) {
        guillermo.dorsal = 11;
      } else {
        players.push({ id: 'p_guillermo', name: 'Guillermo', dorsal: 11 });
      }
    }

    var matches = Array.isArray(source.matches) && source.matches.length > 0
      ? source.matches.map(function (m, idx) {
          var normalizedStats = {};
          if (m && m.statsByPlayer && typeof m.statsByPlayer === 'object') {
            Object.keys(m.statsByPlayer).forEach(function (pid) {
              var s = m.statsByPlayer[pid] || {};
              var empty = defaults.createEmptyPlayerMatchStats();
              Object.keys(empty).forEach(function (k) {
                if (s[k] !== undefined) empty[k] = s[k];
              });
              normalizedStats[pid] = empty;
            });
          }
          return {
            id: m && m.id ? String(m.id) : 'm_' + Date.now() + '_' + idx,
            round: m && m.round ? Number(m.round) : idx + 1,
            label: m && m.label ? String(m.label) : 'Jornada ' + (idx + 1),
            competition: m && m.competition ? String(m.competition) : 'Liga',
            date: m && m.date ? String(m.date) : '',
            opponent: m && m.opponent ? String(m.opponent) : 'Rival',
            venueType: m && (m.venueType === 'Casa' || m.venueType === 'Fuera') ? m.venueType : 'Casa',
            venue: m && m.venue ? String(m.venue) : 'Pabellón Malasmañanas',
            goalsFor: m && m.goalsFor !== undefined ? Math.max(0, Number(m.goalsFor) || 0) : 0,
            goalsAgainst: m && m.goalsAgainst !== undefined ? Math.max(0, Number(m.goalsAgainst) || 0) : 0,
            statsByPlayer: normalizedStats
          };
        })
      : base.matches;

    var rules = Object.assign({}, defaults.DEFAULT_SCORING_RULES);
    if (source.scoringRules && typeof source.scoringRules === 'object') {
      Object.keys(defaults.DEFAULT_SCORING_RULES).forEach(function (k) {
        if (source.scoringRules[k] !== undefined && !isNaN(Number(source.scoringRules[k]))) {
          rules[k] = Number(source.scoringRules[k]);
        }
      });
    }

    return {
      version: 6,
      teamName: source.teamName ? String(source.teamName) : base.teamName,
      competition: source.competition ? String(source.competition) : base.competition,
      players: players,
      matches: matches,
      scoringRules: rules
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var initial = defaults.createInitialState();
        saveState(initial);
        return initial;
      }
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaults.createInitialState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function parseImportedJSON(jsonText) {
    var parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('El archivo JSON no tiene un formato válido.');
    }
    var target = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!Array.isArray(target.players) || !Array.isArray(target.matches)) {
      throw new Error('El archivo JSON no contiene datos de plantilla o calendario.');
    }
    return normalizeState(parsed);
  }

  function buildJSONExportPayload(state) {
    return {
      app: 'Cañeros FS Fantasy',
      exportedAt: new Date().toISOString(),
      version: 6,
      data: state
    };
  }

  function csvEscape(value) {
    var str = String(value === null || value === undefined ? '' : value);
    if (str.indexOf(';') !== -1 || str.indexOf('"') !== -1 || str.indexOf('\n') !== -1 || str.indexOf('\r') !== -1) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function buildStandingsCSV(state) {
    var rows = scoring.calculateSeasonStandings(state).slice().sort(function (a, b) {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return (a.player.dorsal || 0) - (b.player.dorsal || 0);
    });

    var headers = [
      'Dorsal',
      'Jugador',
      'PJ',
      'Puntos Fantasy',
      'Media/Partido',
      'Goles',
      'Asistencias',
      'Tiros a Puerta',
      'Regates Completados',
      'Paradas',
      'MVPs',
      'Portería a Cero',
      'T. Amarillas',
      'Doble Amarilla',
      'Rojas Directas',
      'Total Tarjetas',
      'Penalti Parado',
      'Penalti Fallado',
      'Propia Puerta'
    ];

    var lines = [headers.map(csvEscape).join(';')];
    rows.forEach(function (r) {
      lines.push([
        r.player.dorsal,
        r.player.name,
        r.matchesPlayed,
        scoring.formatPoints(r.totalPoints).replace('.', ','),
        scoring.formatPoints(r.avgPoints).replace('.', ','),
        r.goals,
        r.assists,
        r.shotsOnTarget,
        r.dribbles,
        r.saves,
        r.mvps,
        r.cleanSheets,
        r.yellowCards,
        r.doubleYellows,
        r.redCards,
        r.totalCards,
        r.penaltySaved,
        r.penaltyMissed,
        r.ownGoals
      ].map(csvEscape).join(';'));
    });

    return '\uFEFF' + lines.join('\r\n');
  }

  function triggerDownload(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function getTodaySlug() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function downloadBackupJSON(state) {
    var payload = JSON.stringify(buildJSONExportPayload(state), null, 2);
    triggerDownload('caneros-fs-backup-' + getTodaySlug() + '.json', payload, 'application/json;charset=utf-8');
  }

  function downloadStandingsCSV(state) {
    var csv = buildStandingsCSV(state);
    triggerDownload('caneros-fs-estadisticas-' + getTodaySlug() + '.csv', csv, 'text/csv;charset=utf-8');
  }

  global.CanerosStorage = {
    STORAGE_KEY: STORAGE_KEY,
    normalizeState: normalizeState,
    loadState: loadState,
    saveState: saveState,
    parseImportedJSON: parseImportedJSON,
    buildJSONExportPayload: buildJSONExportPayload,
    buildStandingsCSV: buildStandingsCSV,
    downloadBackupJSON: downloadBackupJSON,
    downloadStandingsCSV: downloadStandingsCSV
  };
})(typeof window !== 'undefined' ? window : globalThis);
