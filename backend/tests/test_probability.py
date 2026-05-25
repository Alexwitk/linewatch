from app.services.odds_api import american_to_implied_probability

def test_positive_american_odds():
    assert american_to_implied_probability(150) == 0.4

def test_negative_american_odds():
    assert american_to_implied_probability(-150) == 0.6
