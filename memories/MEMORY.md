After any impl, run `yarn tsc --noEmit && yarn lint`, zero errors. For major changes also `yarn build`. Present output, fix immediately, never skip.
§
When creating implementation plans, always write them to .hermes/plans/<feature-name>.md. Do NOT just write plans inline in the terminal — update the .md file. The user reads plans from the file.
§
Prefers JSON columns (JsonB with typed parse utility) over individual columns for plan limits/configs. Example: `limits Json?` with `parsePlanLimits()` utility instead of `max_products Int?`, `max_spots Int?` etc. Reason: avoids migrations when adding new limits later.
§
Storr: ~/Documents/catatia/storr-website. Next.js 15, Ant Design 5, Prisma, PostgreSQL, Stripe Connect v2. Plans in .hermes/plans/. Layers: providers→controllers→hooks→contents. After any code change: yarn tsc --noEmit + yarn lint, zero errors.
§
Senoko Energy (wearesection): Flutter at ~/Documents/wearesection/senoko-energy/senoko-mobile-app (Riverpod+AutoRoute+Drift+Dio+Firebase, 3 flavors dev/uat/prod, keystore at android/keystore/ git-ignored, dual entry main.dart + main_admin.dart, build outputs at build/app/outputs/ not android/app/build/outputs/). Build: `bash scripts/build_android.sh <flavor> apk|aab` (preferred over direct flutter commands). Fastlane: gem install > bundler on Ruby 3.3+. Java at /opt/android-studio-for-platform/jbr, SDK at ~/Android/Sdk. flutter clean required before every build due to dart-define cache bug.
§
NEVER commit changes. Only stage/prepare changes — let the user review and commit manually. User explicitly said: "never do commit by your end. please keep it on changes first, let me review and do commit manually"
§
Senoko governance: wrapper calls wearesection/.github@main (ci-dotnet/security-scan/sonarqube-quality-gate/observability-check). CI working_directory=Senoko.Api, dotnet=10.0.x. Org secrets: SONARQUBE_TOKEN, SONARQUBE_HOST_URL. Governance local: ~/Documents/section/general/github-organizations/. Pitfall: heredocs in GH Actions run blocks break when delimiter at YAML column 0 — use printf.