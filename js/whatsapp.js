(function (global) {
  'use strict';

  var scoring = global.CanerosScoring || (typeof require !== 'undefined' ? require('./scoring.js') : null);

  function formatDisplayDate(isoDate) {
    if (!isoDate) return 'Por confirmar';
    var parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function plural(count, singular, pluralWord) {
    return count + ' ' + (count === 1 ? singular : pluralWord);
  }

  function getPlayerStatLabels(player, match, rawStats) {
    var s = rawStats || {};
    var items = [];

    if (Number(s.goals) > 0) items.push(plural(Number(s.goals), 'Gol', 'Goles'));
    if (Number(s.assists) > 0) items.push(plural(Number(s.assists), 'Asistencia', 'Asistencias'));
    if (Number(s.shotsOnTarget) > 0) items.push(plural(Number(s.shotsOnTarget), 'Tiro a puerta', 'Tiros a puerta'));
    if (Number(s.dribbles) > 0) items.push(plural(Number(s.dribbles), 'Regate', 'Regates'));
    if (Number(s.saves) > 0) items.push(plural(Number(s.saves), 'Parada', 'Paradas'));
    if (Number(s.penaltySaved) > 0) items.push(plural(Number(s.penaltySaved), 'Penalti parado', 'Penaltis parados'));
    if (Number(s.yellowCards) > 0) items.push(plural(Number(s.yellowCards), 'Amarilla', 'Amarillas'));
    if (Number(s.doubleYellows) > 0) items.push(plural(Number(s.doubleYellows), 'Doble amarilla', 'Dobles amarillas'));
    if (Number(s.redCards) > 0) items.push(plural(Number(s.redCards), 'Roja directa', 'Rojas directas'));
    if (Number(s.penaltyMissed) > 0) items.push(plural(Number(s.penaltyMissed), 'Penalti fallado', 'Penaltis fallados'));
    if (Number(s.ownGoals) > 0) items.push(plural(Number(s.ownGoals), 'Propia puerta', 'Propias puerta'));

    if (s.mvp) items.push('MVP');

    return items;
  }

  function formatMatchSummaryForWhatsApp(match, players) {
    if (!match) return '';

    var playedPlayers = [];
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var raw = match.statsByPlayer && match.statsByPlayer[p.id];
      if (!raw || !raw.played) continue;
      playedPlayers.push({ player: p, stats: raw });
    }

    playedPlayers.sort(function (a, b) {
      return (Number(a.player.dorsal) || 0) - (Number(b.player.dorsal) || 0);
    });

    var mvps = playedPlayers
      .filter(function (r) { return r.stats.mvp; })
      .map(function (r) { return '#' + r.player.dorsal + ' ' + r.player.name; });

    var lines = [];
    lines.push('*CAÑEROS FS - ' + match.label + '*');
    lines.push(formatDisplayDate(match.date) + ' | Cañeros FS ' + (match.goalsFor || 0) + ' - ' + (match.goalsAgainst || 0) + ' ' + match.opponent);

    if (mvps.length > 0) {
      lines.push('MVP: ' + mvps.join(', '));
    }

    lines.push('');

    if (playedPlayers.length === 0) {
      lines.push('Sin jugadores registrados.');
    } else {
      for (var j = 0; j < playedPlayers.length; j++) {
        var entry = playedPlayers[j];
        var statLabels = getPlayerStatLabels(entry.player, match, entry.stats);
        var textStats = statLabels.length > 0 ? statLabels.join(', ') : 'Jugó (sin acciones)';
        lines.push('*#' + entry.player.dorsal + ' ' + entry.player.name + ':* ' + textStats);
      }
    }

    return lines.join('\n');
  }

  global.CanerosWhatsApp = {
    formatDisplayDate: formatDisplayDate,
    getPlayerStatLabels: getPlayerStatLabels,
    formatMatchSummaryForWhatsApp: formatMatchSummaryForWhatsApp
  };
})(typeof window !== 'undefined' ? window : globalThis);
