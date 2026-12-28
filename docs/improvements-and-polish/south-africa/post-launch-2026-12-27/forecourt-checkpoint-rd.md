# Gameplay R&D — forecourt purchase is one cash-and-fuel checkpoint

**Priority P1 progress integrity; documentation and deterministic test fixture only.** Baseline main `742528ad093ed548372cf76602a21fed990166c5`. Distinct from #650 parking and #652 car boarding. Uses actual native methods and isolated Map-only storage, synthetic stationary sedan, no player or live account data, no simulated real-world purchase.

## Reproduced

A player begins with R500 and 18 L in a 45 L fictional sedan, chooses a R200 fill, and runs 30 × 1/60 simulated ticks. Live state: R403 and 22.5 L. The visible purchase makes sense, but independently persisted cash and fuel do not always describe the same transaction.

| Boundary | Live state | Reopened fixture state |
|--|--|--|
| Drive away at speed .7 (interrupt) | R403 / 22.5 L, pump stopped | R500 / 22.5 L — debit lost |
| Call world save while pumping | R403 / 22.5 L | R403 / 18 L — purchased fuel lost |
| Step out then call world save | R403 / 22.5 L | R403 / 18 L — purchased fuel lost |
| Drive-away then world save | R403 / 22.5 L | R403 / 22.5 L |
| Explicit manual checkpoint while pumping | R403 / 22.5 L | R403 / 22.5 L |
| Normal completion | R301 / 27.259259 L | R301 / 27.259259 L |
| Manual checkpoint with injected Life write failure | rejected | R500 / 18 L (rollback) |
| No funds | refusal | unchanged |

The full normal fill has a separate minor display discrepancy: R200 message vs R199 actual integer credits debit due fractional accumulation. Treat receipt arithmetic as an explicit contract; don't infer a real financial transaction.

## Source

`projects/templates/open-world/daily.js` `forecourt`, `act('fuel:200')`, `stepFuel` update StreetPlay credits and Life fuel; drive-away stop saves Life only. `life.js` persists fuel, `streetplay.js` persists credits. `manager.js:1087` calls world save after >12 seconds of simulation, which writes world/dispatch but not Life. Stepping out clears the pump without a coordinated receipt. `local-checkpoint.js` supports synchronous manual rollback; do not claim crash/cross-tab atomicity without additional durable-revision tests.

The attached probe executes actual Daily, Life, StreetPlay and GeoWorld methods with synthetically seeded state, explicitly calls their save methods, loads fresh Life and persisted cash, and records every write. All 336 imported source blob SHAs matched latest main. Independent repeat SHA256 `14aa04bfb32bf39ff457bc944c73fbb2d07c200e94fcde7d4ae753f7a03c123c`; complete evidence `forecourt-checkpoint-observed.json`. Actual browser timing and actual user loss have not been verified; the method-level split windows are deterministic.

## Implementation acceptance

- Give an in-game fill a transaction identity and one consistent accepted-volume + committed integer-credit ledger/receipt. Reuse checkpoint infrastructure; at an explicit, periodic or stop checkpoint, persist both sides consistently, or roll back both. Test injected failure at each write, interrupted transitions and fresh restore. To claim durability against kill/reload at every instruction boundary, a revision/journal or equivalent recoverable transaction is required.
- A save while active records a completed partial fill at an exact checkpoint. On rejoin, that checkpoint should not resume or duplicate the delivery, debit or receipt. Cancel coherently on exit, speed/distance, vehicle change; no changes to a different vehicle.
- Preserve successful complete fill, zero-cash refusal, existing manual Save Game, autosave, price rules, vehicle state and Story/Online isolation. Confirm displayed receipt agrees with integer debit and actually delivered litres.
- Make each test validate both live and reopened identity-keyed cash/fuel plus no duplicate request/effect. Do not work around the split by writing either key independently or changing price balance.
- Interim player precaution: complete the fill or stop, then perform a successful manual Save Game before refreshing. This is a precaution for the synthetic reproduction, not a claim of actual player loss.

Probe: `node forecourt-checkpoint-probe.mjs <checkout>` (local fixture, no network). No code/runtime edits are included.
