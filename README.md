# OpenRTB Simulator

Change the response time of a bidder and see when its bid stops counting. Run a synthetic auction, inspect the OpenRTB request and individual responses, then replay the same settings against a local mock DSP.

![Four bidders with a late high bid and a 120 ms deadline](docs/preview.png)

## Try it in a minute

Open `index.html` in a current browser. No installation, build, account or network access is required.

1. In **Mixed responses**, Atlas wins at $3.20 CPM. Nova offers $4.10 but replies at 142 ms, past the 120 ms deadline.
2. Change **Timeout** to 150 and choose **Run auction**. Nova now wins. Click a bidder on the timeline to inspect its response.
3. Choose **Second price** to load the second-price example. Atlas bids $3.20 but pays $2.81. Its response still shows the original offer.
4. Use **…** beside a bidder to send no bid (HTTP 204), return the wrong impression ID or remove the bidder. **Add** supports up to eight bidders.
5. **Export** downloads the last completed run as JSON. Choose **Load report** from the scenario menu to replay the configuration. The simulator recalculates the result and assigns a new run number.

The scenario menu also includes equal bids, a high floor, all timeouts, all no-bids and a wrong impression ID. Selecting a preset replaces the current settings and runs it. Reset restores the first example.

## What counts

The simulator uses a subset of [OpenRTB 2.6](https://github.com/InteractiveAdvertisingBureau/openrtb2.x/blob/main/2.6.md) with one synthetic banner or video impression, USD prices per thousand impressions and one response per bidder. The following are the exchange rules for this example.

- A bid must reference the requested impression, arrive at or before `tmax` and meet or exceed `bidfloor`. A timeout takes precedence over other reasons for exclusion.
- The highest eligible bid wins. Equal bids are ordered by response time and then by their position in the bidder list.
- First price (`at: 1`) charges the winner's bid. Second price plus (`at: 2`) charges the next eligible bid plus $0.01, bounded by the floor and the winning bid. A sole eligible bidder pays the floor in that mode.
- The exchange closes when the last response arrives or the deadline expires, whichever comes first. The log shows simulated offsets from dispatch. Late replies remain visible but cannot change a closed auction.
- Prices use whole cents. The simulator does not serve creatives, call partner endpoints, validate the entire specification or perform billing.

## Optional local HTTP mock

Use Node.js 22 or later. Run `node mock.cjs` for the default bidders, or pass a report exported from the browser, for example `node mock.cjs auction-002.json`. The process prints its available paths and listens only on 127.0.0.1:8787. Stop it with Ctrl+C.

In another terminal, ask the simulated exchange for its test request and send it to Atlas:

```sh
curl -fsS http://127.0.0.1:8787/request > request.json
curl -i http://127.0.0.1:8787/bid/atlas -H 'Content-Type: application/json' --data-binary @request.json
```

The mock accepts a JSON request up to 64 KiB with `test: 1`, a string ID and one impression with its own string ID and a sized banner or video. Use only synthetic examples and USD. It returns the configured response after the chosen delay, even if the caller has already timed out. The caller handles auction decisions. Real HTTP timings include local overhead. The browser does not connect to this process.

## Privacy and tests

The page keeps settings in memory and uses no analytics, remote assets or browser storage. Copy and export are explicit actions. Review reports before sharing. Reload to clear the session.

Run `node --test test/*.test.cjs` from the project directory. The HTTP tests use an ephemeral loopback port.

[MIT License](LICENSE)

Built by [Evgeny](https://github.com/FounderByAI) · [X](https://x.com/FounderByAI) · [Telegram](https://t.me/FounderByAI)
