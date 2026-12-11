-- Expand pro_onboarding_sessions.trade constraint to support all 14 standard website trades
-- plus custom trades (2 to 30 characters), matching website registration validation.

ALTER TABLE public.pro_onboarding_sessions
  DROP CONSTRAINT IF EXISTS pro_onboarding_sessions_trade_check;

ALTER TABLE public.pro_onboarding_sessions
  ADD CONSTRAINT pro_onboarding_sessions_trade_check
  CHECK (char_length(btrim(trade)) BETWEEN 2 AND 30);
