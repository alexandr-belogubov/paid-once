# Paid Once

[![BloodPkg](https://bloodpkg.org/badge/alexandr-belogubov/paid-once.svg)](https://bloodpkg.org/pkg/alexandr-belogubov/paid-once/)

**Can a webhook pay twice?** A tiny affiliate commission simulator built with [Blood](https://blood-lang.org/) and WebAssembly.

[Replay the demo](https://alexandr-belogubov.github.io/paid-once/) · [Download the offline HTML](https://github.com/alexandr-belogubov/paid-once/releases/latest/download/paid-once.html) · [Read the model](model.blood) · [Try Refgrow](https://refgrow.com/?utm_source=paid_once&utm_medium=github&utm_campaign=blood)

[![The same six webhook deliveries produce commissions of $50, $30 or $25 under different policies.](docs/preview.png)](https://alexandr-belogubov.github.io/paid-once/)

Start with a $100 sale, a $50 renewal, a $25 partial refund against the sale and a 20% affiliate rate. The correct total is **$25**. Now deliver each fact twice. What happens if both copies of the refund get there first?

| Policy | Refund-first example | Wrong final totals |
| --- | ---: | ---: |
| Pay every delivery | $50 | 720 / 720 |
| Deduplicate but drop unmatched refunds | $30 | 120 / 720 |
| Keep each fact once and reconcile | $25 | 0 / 720 |

There are 6! = 720 permutations of six **labeled** deliveries. P1 and P2 share a first-payment ID, N1 and N2 share a renewal payment ID, R1 and R2 share a refund ID. Ignoring delivery labels leaves 90 distinct event-type sequences. In one of the six ways to interleave the two refunds with the two first-payment notifications, both refunds arrive first. The renewal can appear anywhere.

The counts describe this exhaustive synthetic example. They say nothing about the frequency of real billing failures. The model has no provider credentials, accounts, network imports or customer data. It cannot inspect your payment system or issue payouts. The browser fetches the module once and calculates locally.

## Run the native CLI

Tested with [Blood 0.0.27](https://github.com/anomalyco/blood/releases/tag/v0.0.27). No extra Blood packages required.

```sh
blood check
blood test
blood run
blood run -- 10000 5000 2500 2000
```

The arguments are sale cents, renewal cents, refund cents and basis points. Each amount is an integer from 0 through 1,000,000,000. The refund cannot exceed the sale. The rate is 0 through 10,000. Commission is rounded half up on the net of each invoice.

## Rebuild and verify

The demo in `docs/` is ready to serve over HTTP. Rebuilding it requires `wasm-ld` on PATH or `BLOOD_WASM_LD` set to its absolute path. Use Node 20+ for the independent test oracle.

```sh
blood build --release --target wasm32-unknown-unknown --emit cdylib -o docs/model.wasm
blood build --release -o paid_once
node verify.mjs ./paid_once
node offline.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open the generated `paid-once.html` directly for a single-file offline demo, or visit [localhost](http://127.0.0.1:8080/). The verifier checks 90,720 individual totals across seven prefixes of each delivery order, three policies and six fixtures. It also compares the native summaries. Production systems must additionally handle persistence, provider-specific identities, verification, concurrency, multiple refunds, reversals and settlement timing.

Built for developers exploring [affiliate tracking with Refgrow](https://refgrow.com/?utm_source=paid_once&utm_medium=readme&utm_campaign=blood). This educational model is independent of Refgrow's billing code.

[MIT](LICENSE) · [Blood runtime notice](BLOOD-LICENSE)
