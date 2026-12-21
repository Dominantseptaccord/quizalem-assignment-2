# Reproduce the measurements

Use the same machine, browser and viewport for both Git branches. Use a normal build for startup and UI timings and a separate React profiling build for `Profiler.onRender`. Profile results measure React render time, not full frame time.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run build -- --mode profile --outDir dist/profile
```

Serve each output with Vite Preview, for example `npm.cmd run preview -- --outDir dist --port 5422 --strictPort` and `npm.cmd run preview -- --outDir dist/profile --port 5423 --strictPort --bypass-lock`. The benchmark runner is on `main`. Set `PLAYWRIGHT_MODULE` to an absolute path to Playwright's `index.mjs`, with Chromium installed, then run:

```powershell
node scripts/benchmark.mjs optimized 5422 5423 dist
```

For a separate baseline checkout, build the same two variants from `baseline` and pass the corresponding ports and path to its normal output. The harness opens a fresh context for each visit. After one warm-up, it measures five visits per build at 1440 × 900 with 4× CDP CPU throttling. It checks the full row count, useful filters, the last record, and mobile overflow. The render-only probe toggles Dataset notes with the data unchanged.

Lighthouse was run on the logged-out landing page using its desktop preset and Performance category. Those measurements cover the initial delivery path. The Results interaction is measured separately. Open the Chrome trace JSON with **DevTools → Performance → Load profile**. React's profiling callback logs ResultsTable timings to the User Timing track. Inspect the `benchmark.json` sample arrays for all runs and the Vite manifest for the chunk dependency graph. Gzip sizes are computed from the emitted JavaScript files with Node zlib.

Each variant directory includes the Results screenshot, a React DevTools Profiler flame graph, a Chrome Performance screenshot with React tracks, the importable CDP trace, the Vite manifest, and three Lighthouse reports in HTML and JSON. The Lighthouse screenshot shows the first run. The report tables use the medians.

For the flame graphs, build with `npm.cmd run build -- --mode profile --minify false`, open the React DevTools Profiler panel after signing in, start recording, and click Results. Stop recording after the table appears and select its mount commit. These profiling builds preserve component names and the screenshots show individual commits from a separate recording without CPU throttling.

For the loading figures, open Chrome Network in a fresh browser profile, select the **JS** filter, and start at sign-in. Capture the request list there and again after opening Results. `resource-timing-stages.json` records the script filenames and decoded sizes on sign-in, student overview and Results for each build. The optimized Suspense screenshot uses a controlled delay on the Results JavaScript request. That delay applies only to the illustration. The bundle comparison uses `build-asset-sizes.json`, with JavaScript gzip sizes verified against emitted files using Node zlib and font sizes summed from the three emitted assets per build.

The images in `evidence/report-figures/` combine the Network and Lighthouse screenshots, show the actual rendering source lines, and visualize values from the raw audit and benchmark files. The results table uses the benchmark medians, while the navigation chart shows all five normal-build visits for each version.

The evidence does not measure remote backend latency or JavaScript heap retention. The JSON workspace service runs locally, and the Results dataset is generated in the browser from a deterministic fixture.
