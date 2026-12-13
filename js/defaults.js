(function (global) {
  'use strict';

  var DEFAULT_SCORING_RULES = {
    goal: 3,
    assist: 1,
    mvp: 3,
    clean_sheet: 3,
    yellow_card: -1,
    double_yellow: -3,
    red_card: -5,
    save: 0.5,
    penalty_saved: 3,
    penalty_missed: -2,
    own_goal: -2,
    shot_on_target: 0.5,
    dribble_completed: 1
  };

  var SCORING_RULE_METADATA = [
    {
      group: 'Goles y asistencias',
      items: [
        { key: 'goal', label: 'Gol', step: 0.5 },
        { key: 'assist', label: 'Asistencia', step: 0.5 }
      ]
    },
    {
      group: 'Extras',
      items: [
        { key: 'mvp', label: 'MVP', step: 0.5 },
        { key: 'clean_sheet', label: 'Portería a cero', step: 0.5 }
      ]
    },
    {
      group: 'Tarjetas (restan)',
      items: [
        { key: 'yellow_card', label: 'Tarjeta amarilla', step: 0.5 },
        { key: 'double_yellow', label: 'Expulsión por doble amarilla', step: 0.5 },
        { key: 'red_card', label: 'Roja directa', step: 0.5 }
      ]
    },
    {
      group: 'Acciones extra (opcionales)',
      items: [
        { key: 'save', label: 'Paradas', step: 0.5 },
        { key: 'penalty_saved', label: 'Penalti parado', step: 0.5 },
        { key: 'penalty_missed', label: 'Penalti fallado', step: 0.5 },
        { key: 'own_goal', label: 'Gol en propia puerta', step: 0.5 },
        { key: 'shot_on_target', label: 'Tiro a Puerta', step: 0.5 },
        { key: 'dribble_completed', label: 'Regate Completado', step: 0.5 }
      ]
    }
  ];

  var STAT_FIELDS = [
    { key: 'goals', label: 'Goles', tone: 'positive' },
    { key: 'assists', label: 'Asistencias', tone: 'positive' },
    { key: 'shotsOnTarget', label: 'Tiro a puerta', tone: 'positive' },
    { key: 'dribbles', label: 'Regates', tone: 'positive' },
    { key: 'saves', label: 'Paradas', tone: 'positive' },
    { key: 'penaltySaved', label: 'Pen. parado', tone: 'positive' },
    { key: 'yellowCards', label: 'Amarilla', tone: 'negative' },
    { key: 'doubleYellows', label: '2ª Amarilla', tone: 'negative' },
    { key: 'redCards', label: 'Roja directa', tone: 'negative' },
    { key: 'penaltyMissed', label: 'Pen. fallado', tone: 'negative' },
    { key: 'ownGoals', label: 'Propia puerta', tone: 'negative' }
  ];

  var PRELOADED_PLAYERS = [
    { id: 'p1', name: 'Pablo Rebollo Márquez', dorsal: 1 },
    { id: 'p3', name: 'José Lluyot Baeza', dorsal: 3 },
    { id: 'p5', name: 'Javier Jesús Dominguez', dorsal: 5 },
    { id: 'p8', name: 'Mario Herrera Muñoz', dorsal: 8 },
    { id: 'p9', name: 'Pedro Jose Fernandez Garcia', dorsal: 9 },
    { id: 'p10', name: 'Hugo Segura Fernández', dorsal: 10 },
    { id: 'p_guillermo', name: 'Guillermo', dorsal: 11 },
    { id: 'p12', name: 'Alejandro Sierra Márquez', dorsal: 12 },
    { id: 'p13', name: 'Darío Segura Fernández', dorsal: 13 },
    { id: 'p17', name: 'Manuel Jesus Rosa Perez', dorsal: 17 },
    { id: 'p23', name: 'Alejandro Acosta Miñón', dorsal: 23 }
  ];

  var PRELOADED_MATCHES = [
    { id: 'j1', round: 1, label: 'Jornada 1', competition: 'Liga', date: '2026-12-13', opponent: 'Growshop Montequinto', venueType: 'Casa', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j2', round: 2, label: 'Jornada 2', competition: 'Liga', date: '2026-12-20', opponent: 'The Dream Team', venueType: 'Fuera', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j3', round: 3, label: 'Jornada 3', competition: 'Liga', date: '2027-01-10', opponent: 'Schön Autos', venueType: 'Casa', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j4', round: 4, label: 'Jornada 4', competition: 'Liga', date: '2027-01-17', opponent: 'Desavío Oromana', venueType: 'Casa', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j5', round: 5, label: 'Jornada 5', competition: 'Liga', date: '2027-01-24', opponent: 'Gambas Balompié FS', venueType: 'Fuera', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j6', round: 6, label: 'Jornada 6', competition: 'Liga', date: '2027-03-07', opponent: 'Growshop Montequinto', venueType: 'Fuera', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j7', round: 7, label: 'Jornada 7', competition: 'Liga', date: '2027-03-14', opponent: 'The Dream Team', venueType: 'Casa', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j8', round: 8, label: 'Jornada 8', competition: 'Liga', date: '2027-04-04', opponent: 'Schön Autos', venueType: 'Fuera', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j9', round: 9, label: 'Jornada 9', competition: 'Liga', date: '2027-04-11', opponent: 'Desavío Oromana', venueType: 'Fuera', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} },
    { id: 'j10', round: 10, label: 'Jornada 10', competition: 'Liga', date: '2027-04-18', opponent: 'Gambas Balompié FS', venueType: 'Casa', venue: 'Pabellón Malasmañanas', goalsFor: 0, goalsAgainst: 0, statsByPlayer: {} }
  ];

  function createEmptyPlayerMatchStats() {
    return {
      played: false,
      mvp: false,
      goals: 0,
      assists: 0,
      shotsOnTarget: 0,
      dribbles: 0,
      saves: 0,
      penaltySaved: 0,
      yellowCards: 0,
      doubleYellows: 0,
      redCards: 0,
      penaltyMissed: 0,
      ownGoals: 0
    };
  }

  function createInitialState() {
    return {
      version: 6,
      teamName: 'Cañeros FS',
      competition: 'Liga Local Fútbol Sala Alcalá 2026-2027',
      players: JSON.parse(JSON.stringify(PRELOADED_PLAYERS)),
      matches: JSON.parse(JSON.stringify(PRELOADED_MATCHES)),
      scoringRules: Object.assign({}, DEFAULT_SCORING_RULES)
    };
  }

  global.CanerosDefaults = {
    DEFAULT_SCORING_RULES: DEFAULT_SCORING_RULES,
    SCORING_RULE_METADATA: SCORING_RULE_METADATA,
    STAT_FIELDS: STAT_FIELDS,
    PRELOADED_PLAYERS: PRELOADED_PLAYERS,
    PRELOADED_MATCHES: PRELOADED_MATCHES,
    createEmptyPlayerMatchStats: createEmptyPlayerMatchStats,
    createInitialState: createInitialState
  };
})(typeof window !== 'undefined' ? window : globalThis);
