//+------------------------------------------------------------------+
//|                                           SafePreTradeCheck.mqh  |
//|                    Copyright 2026 ProEA Lab (FLAWLESS FRANCIUM)  |
//|         License: MIT — share freely, keep this header            |
//|         Source:  https://proea.app/en/ea/mtr-source              |
//+------------------------------------------------------------------+
#ifndef PROEA_SAFE_PRETRADE_CHECK_MQH
#define PROEA_SAFE_PRETRADE_CHECK_MQH

//+------------------------------------------------------------------+
//| Returns true once at new-bar open (after bar [1] has closed).    |
//| Initializes lastBarTime on first call (lastBarTime == 0) so      |
//| attaching/reloading the EA mid-bar never triggers on tick 1.     |
//+------------------------------------------------------------------+
bool ProEA_IsNewBar(const string symbol, const ENUM_TIMEFRAMES tf, datetime &lastBarTime)
{
   datetime currentBar = iTime(symbol, tf, 0);
   if(currentBar <= 0)
      return false;
   if(lastBarTime == 0)
   {
      lastBarTime = currentBar;
      return false;
   }
   if(currentBar <= lastBarTime)
      return false;
   lastBarTime = currentBar;
   return true;
}

//+------------------------------------------------------------------+
//| Checks current symbol spread (points) against caller threshold.  |
//| Uses 3-arg SymbolInfoInteger to fail closed on unsynced symbols. |
//+------------------------------------------------------------------+
bool ProEA_IsSpreadAcceptable(const string symbol, const int maxSpreadPoints)
{
   if(maxSpreadPoints <= 0)
      return false;
   long spreadPts = 0;
   if(!SymbolInfoInteger(symbol, SYMBOL_SPREAD, spreadPts))
      return false;
   return (spreadPts >= 0 && spreadPts <= maxSpreadPoints);
}

//+------------------------------------------------------------------+
//| Computes decimal precision from broker SYMBOL_VOLUME_STEP.       |
//+------------------------------------------------------------------+
int ProEA_VolumeDigits(const double stepLot)
{
   int digits = 0;
   double scaled = stepLot;
   while(digits < 8 && MathAbs(scaled - MathRound(scaled)) > 1e-8)
   {
      scaled *= 10.0;
      digits++;
   }
   return digits;
}

//+------------------------------------------------------------------+
//| Normalizes risk-derived volume to broker step/max limits.        |
//| Returns 0.0 for NaN/Inf or values below SYMBOL_VOLUME_MIN so     |
//| zero-size signals are never silently clamped up to minLot.       |
//+------------------------------------------------------------------+
double ProEA_NormalizeLots(const string symbol, const double rawLots)
{
   if(!MathIsValidNumber(rawLots))
      return 0.0;
   double minLot  = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MIN);
   double maxLot  = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MAX);
   double stepLot = SymbolInfoDouble(symbol, SYMBOL_VOLUME_STEP);
   if(minLot <= 0.0 || maxLot <= 0.0 || stepLot <= 0.0 || rawLots < minLot)
      return 0.0;

   double clamped   = MathMin(maxLot, rawLots);
   double steps     = MathFloor((clamped + 1e-12) / stepLot);
   int    lotDigits = ProEA_VolumeDigits(stepLot);
   double lots      = NormalizeDouble(steps * stepLot, lotDigits);
   return (lots >= minLot && lots <= maxLot) ? lots : 0.0;
}

//+------------------------------------------------------------------+
//| Verifies sufficient free margin for proposed market order.       |
//+------------------------------------------------------------------+
bool ProEA_HasFreeMargin(const string symbol, const ENUM_ORDER_TYPE orderType, const double lots)
{
   if(lots <= 0.0)
      return false;
   if(orderType != ORDER_TYPE_BUY && orderType != ORDER_TYPE_SELL)
      return false;

   double price = (orderType == ORDER_TYPE_BUY)
                  ? SymbolInfoDouble(symbol, SYMBOL_ASK)
                  : SymbolInfoDouble(symbol, SYMBOL_BID);
   if(price <= 0.0)
      return false;

   double requiredMargin = 0.0;
   if(!OrderCalcMargin(orderType, symbol, lots, price, requiredMargin) || requiredMargin < 0.0)
      return false;

   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   return (freeMargin > requiredMargin);
}

//+------------------------------------------------------------------+
//| Combined pre-trade risk & execution hygiene gate                 |
//+------------------------------------------------------------------+
bool ProEA_SafePreTradeGate(const string symbol,
                            const ENUM_TIMEFRAMES tf,
                            const ENUM_ORDER_TYPE orderType,
                            const double rawLots,
                            const int maxSpreadPoints,
                            datetime &lastBarTime,
                            double &outLots)
{
   outLots = 0.0;
   if(!ProEA_IsNewBar(symbol, tf, lastBarTime))
      return false;
   if(!ProEA_IsSpreadAcceptable(symbol, maxSpreadPoints))
      return false;

   double normalized = ProEA_NormalizeLots(symbol, rawLots);
   if(normalized <= 0.0)
      return false;
   if(!ProEA_HasFreeMargin(symbol, orderType, normalized))
      return false;

   outLots = normalized;
   return true;
}

#endif // PROEA_SAFE_PRETRADE_CHECK_MQH
