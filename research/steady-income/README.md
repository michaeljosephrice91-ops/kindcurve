# Does steadier income cost a charity less to raise?

Run on 24 December 2026. This is where the 12% cap in the engine and the
"What we've measured" card on the model page come from.

## Result

Across 1,477 charities in England and Wales that live mainly on donations:

| | Donations move by | Cost of raising £1 |
|---|---|---|
| Steadiest tenth | about 9% a year | 14.3p |
| Unsteadiest tenth | about 83% a year | 23.3p |

So about 1.12 times as much of each pound gets through (95% range 1.08 to 1.16).
The costs allow for size, growth, legacies, trading and year.

**Verdict under the rules fixed beforehand: pattern only.** Steadier charities
spend less to raise each £1. We can't show that becoming steadier is what makes
the difference.

## What it doesn't show

- **Cause.** Only 266 charities had more than one stretch of accounts to compare
  with themselves. That test read +3.8% per doubling of unsteadiness, with a
  range of -3.3% to +11.4%, so it can't settle the question either way.
- **Monthly giving.** The accounts show how steady a charity's donations are, not
  how many of its donors give monthly. Donations can also include grants.
- **That steady means cheap.** Among the 20 biggest steady charities, the cost of
  raising £1 ran from under 1p to 94p.

Itemised fundraising costs start in 2016, so there are ten years at most.

## Running it again

The rules are at the top of `steady_test.py` and were written before the
accounts were opened. `synth.py` tries the method on made-up charities where the
answer is known.

    pip install numpy pandas
    python steady_test.py tcss-charity-finhist-Dec2026.zip
    python synth.py

## Data

McDonnell, D. et al. (2026). *Charity Financial Records*. UK Third and Civil
Society Sector Database. https://uk-third-sector-database.github.io/data/.
Licensed under CC BY 4.0. The December 2026 file was used, and it isn't copied
into this repo.
