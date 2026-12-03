# Does the picture show what changed?

The primary outcome is the existing story rubric's `shows_not_lists`. Secondary outcomes are the other four criteria, overall preference, delivery checks and authoring cost. A reader should see what changed, where it went and what stayed put across the settled beats. These verdicts concern stills. Inspect play, reverse and reduced motion separately in the browser.

## Four matched pairs

Use the build and canal-lock briefs in this folder. Make two fresh pairs per brief, one new plugin deck and one new stock deck per pair. Alternate generation order within each brief. Use independent workspaces and fresh sessions. Both arms receive the same task, capture interface, packages, time, token/tool/call ceilings, author model and output requirements. Only the attached plugin differs. Keep previous decks, judgements and the other arm's output outside the workspaces. Record the checkout, SDK, browser, Node and model versions, task and seed digests before comparing.

On a comparison host, from the repository root, choose an empty results directory outside the checkout. The briefs contain all facts and need no source checkout. Use a pristine copy of the fixture lockfile and install for both arms.

```bash
experiment=$(mktemp -d)
mkdir -p "$experiment/source" "$experiment/packages"
cp tests/fixtures/web_project/package{,-lock}.json "$experiment/packages/"
npm ci --prefix "$experiment/packages" --no-audit --no-fund
brief=build  # also lock
pair=1       # also 2
arm=plugin   # also stock
root="$experiment/$brief/$pair"
task="benchmarks/story_behavior/$brief.md"
seed=(--project "$experiment/source" --project-name source
      --notes benchmarks/story_behavior/reference --packages "$experiment/packages" --task "$task")
python benchmarks/site_task.py prepare "${seed[@]}" --arm "$arm" --workspace "$root/prepared-$arm"
```

Preparation spends no model tokens. After approval, the generation command for one arm is:

```bash
python benchmarks/site_task.py run "${seed[@]}" --arm "$arm" --live \
  --model gemini-4-neon --share-tokens 10000000 --wall-s 5400 \
  --max-model-calls 80 --max-tool-calls 200 \
  --work-root "$root/$arm" --out "$root/result-$arm"
```

Keep all eight outcomes, including refusals, timeouts and decks that fail a check. Verify matching task, project, notes and lockfile hashes in each pair's `run.json`. Keep desktop and phone checks, reduced-motion and no-WebGL findings. Require all six settled desktop beat frames from each arm before judging that pair. A missing or broken delivery is a recorded failure. Never substitute an older deck or drop a difficult brief.

## Blinded judgement and cost

Judge each pair independently on desktop with the unmodified story rubric. The request shown to the judge is the common brief. The deterministic shuffle schedules three calls per order. Use a fresh output folder per pair, task, judge configuration and capture, preserving failed calls for retry within the approved budget. The phone remains a delivery gate.

```bash
compare=(--kind story --size desktop --repeats 3 --request "$task"
         --site "plugin=$root/plugin/site_check" --site "stock=$root/stock/site_check"
         --out "$root/judge")
python benchmarks/site_compare.py "${compare[@]}" --plan
# After approval: use --live --work-root "$root/judge-ledger" in place of --plan.
```

Eight generations have a combined ceiling of 80M author tokens. At six frames per deck, the four pairs schedule 24 judge calls and reserve up to 960,000 judge tokens. The plan reports the actual frame counts and per-pair share before a live comparison. Record input, cached, output and thinking tokens, calls, tool calls, wall time and failed runs separately for authors and judges. Report absolute values and matched plugin/stock ratios. A budget ceiling is not an estimate of the invoice.

Report each pair's votes by presentation order. Credit a deck on a criterion only with a strict majority in **both** orders and a complete schedule. Ties remain ties. A first-position or second-position sweep is inconclusive about the decks. Count deck pairs, not judge repetitions, when describing consistency across briefs. Four pairs form an exploratory comparison. Round Nine's archived verdicts are a calibration check, separate from these fresh runs.
