export type Game = {
  id: number;
  external_game_id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
};

export type CurrentOdd = {
  game_id: number;
  bookmaker: string;
  bookmaker_key: string;
  outcome_name: string;
  price: number;
  implied_probability: number;
  fetched_at: string;
};

export type HistoryPoint = {
  bookmaker: string;
  outcome_name: string;
  price: number;
  implied_probability: number;
  fetched_at: string;
};

export type LineMover = {
  game_id: number;
  matchup: string;
  bookmaker: string;
  outcome_name: string;
  opening_price: number;
  current_price: number;
  movement: number;
};

export type UserPreferences = {
  preferred_sport: string;
  preferred_bookmaker: string | null;
};