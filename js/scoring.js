(function (global) {
  'use strict';

  var defaults = global.CanerosDefaults || (typeof require !== 'undefined' ? require('./defaults.js') : null);

  function roundPoints(val) {
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  }

  function formatPoints(val) {
    var r = roundPoints(val || 0);
    if (Object.is(r, -0)) r = 0;
    return Number.isInteger(r) ? String(r) : String(r);
  }

  function hasMatchData(match) {
    if (!match) return false;
    if ((Number(match.goalsFor) || 0) > 0 || (Number(match.goalsAgainst) || 0) > 0) return true;
    if (match.statsByPlayer) {
      var keys = Object.keys(match.statsByPlayer);
      for (var i = 0; i < keys.length; i++) {
        if (match.statsByPlayer[keys[i]] && match.statsByPlayer[keys[i]].played) return true;
      }
    }
    return false;
  }

  function calculatePlayerMatchPoints(player, match, rawStats, rules) {
    var activeRules = Object.assign({}, defaults.DEFAULT_SCORING_RULES, rules || {});
    var stats = Object.assign({}, defaults.createEmptyPlayerMatchStats(), rawStats || {});
    var breakdown = [];
    var total = 0;

    function addLine(key, label, count, unitPts) {
      if (!count || count === 0) return;
      var pts = roundPoints(count * unitPts);
      total = roundPoints(total + pts);
      breakdown.push({
        key: key,
        label: label,
        count: count,
        unitPts: unitPts,
        points: pts
      });
    }

    addLine('goals', 'Goles', Number(stats.goals) || 0, Number(activeRules.goal));
    addLine('assists', 'Asistencias', Number(stats.assists) || 0, Number(activeRules.assist));

    if (stats.mvp) {
      addLine('mvp', 'MVP', 1, Number(activeRules.mvp));
    }

    var cleanSheetEligible = Boolean(match && Number(match.goalsAgainst) === 0 && stats.played);
    if (cleanSheetEligible) {
      addLine('cleanSheet', 'Portería a cero', 1, Number(activeRules.clean_sheet));
    }

    addLine('saves', 'Paradas', Number(stats.saves) || 0, Number(activeRules.save));
    addLine('penaltySaved', 'Penalti parado', Number(stats.penaltySaved) || 0, Number(activeRules.penalty_saved));
    addLine('shotsOnTarget', 'Tiro a puerta', Number(stats.shotsOnTarget) || 0, Number(activeRules.shot_on_target));
    addLine('dribbles', 'Regate completado', Number(stats.dribbles) || 0, Number(activeRules.dribble_completed));

    addLine('yellowCards', 'T. Amarilla', Number(stats.yellowCards) || 0, Number(activeRules.yellow_card));
    addLine('doubleYellows', 'Doble Amarilla', Number(stats.doubleYellows) || 0, Number(activeRules.double_yellow));
    addLine('redCards', 'Roja Directa', Number(stats.redCards) || 0, Number(activeRules.red_card));
    addLine('penaltyMissed', 'Penalti fallado', Number(stats.penaltyMissed) || 0, Number(activeRules.penalty_missed));
    addLine('ownGoals', 'Propia puerta', Number(stats.ownGoals) || 0, Number(activeRules.own_goal));

    return {
      total: roundPoints(total),
      cleanSheetApplied: cleanSheetEligible,
      breakdown: breakdown,
      stats: stats
    };
  }

  function calculateSeasonStandings(state) {
    var players = state.players || [];
    var matches = state.matches || [];
    var rules = state.scoringRules || defaults.DEFAULT_SCORING_RULES;

    return players.map(function (player) {
      var agg = {
        player: player,
        matchesPlayed: 0,
        totalPoints: 0,
        avgPoints: 0,
        goals: 0,
        assists: 0,
        shotsOnTarget: 0,
        dribbles: 0,
        saves: 0,
        mvps: 0,
        cleanSheets: 0,
        yellowCards: 0,
        doubleYellows: 0,
        redCards: 0,
        totalCards: 0,
        penaltySaved: 0,
        penaltyMissed: 0,
        ownGoals: 0,
        matchHistory: []
      };

      for (var i = 0; i < matches.length; i++) {
        var m = matches[i];
        var raw = m.statsByPlayer && m.statsByPlayer[player.id];
        if (!raw || !raw.played) continue;

        var res = calculatePlayerMatchPoints(player, m, raw, rules);
        agg.matchesPlayed += 1;
        agg.totalPoints = roundPoints(agg.totalPoints + res.total);
        agg.goals += Number(res.stats.goals) || 0;
        agg.assists += Number(res.stats.assists) || 0;
        agg.shotsOnTarget += Number(res.stats.shotsOnTarget) || 0;
        agg.dribbles += Number(res.stats.dribbles) || 0;
        agg.saves += Number(res.stats.saves) || 0;
        agg.mvps += res.stats.mvp ? 1 : 0;
        agg.cleanSheets += res.cleanSheetApplied ? 1 : 0;
        agg.yellowCards += Number(res.stats.yellowCards) || 0;
        agg.doubleYellows += Number(res.stats.doubleYellows) || 0;
        agg.redCards += Number(res.stats.redCards) || 0;
        agg.penaltySaved += Number(res.stats.penaltySaved) || 0;
        agg.penaltyMissed += Number(res.stats.penaltyMissed) || 0;
        agg.ownGoals += Number(res.stats.ownGoals) || 0;

        agg.matchHistory.push({
          matchId: m.id,
          label: m.label,
          opponent: m.opponent,
          points: res.total
        });
      }

      agg.totalCards = agg.yellowCards + agg.doubleYellows + agg.redCards;
      agg.avgPoints = agg.matchesPlayed > 0 ? roundPoints(agg.totalPoints / agg.matchesPlayed) : 0;
      return agg;
    });
  }

  global.CanerosScoring = {
    roundPoints: roundPoints,
    formatPoints: formatPoints,
    hasMatchData: hasMatchData,
    calculatePlayerMatchPoints: calculatePlayerMatchPoints,
    calculateSeasonStandings: calculateSeasonStandings
  };
})(typeof window !== 'undefined' ? window : globalThis);
