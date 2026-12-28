# Feedback relay (one-time setup, about 10 minutes)

Testers do not need a GitHub account. The app posts their message to this small Cloudflare Worker, and the Worker creates an issue in a **private** repository that only you can see. The GitHub token lives in the Worker, never in the app. Cloudflare's free plan is plenty (100,000 requests a day).

## Steps

1. **Private repository.** On GitHub create a new repository `PLAyForge-feedback`, set to **Private**. Open it, press Watch, and choose **Participating and @mentions** (so GitHub does not email you per issue). Optional: add labels `bug`, `enhancement`, `comment`.
2. **Token.** GitHub > Settings > Developer settings > Personal access tokens > **Fine-grained tokens** > Generate new token. Name it `playforge-feedback`, expiry as long as allowed, **Only select repositories** > `PLAyForge-feedback`, Repository permissions > **Issues: Read and write** (nothing else). Copy the token.
3. **Cloudflare.** Make a free account at cloudflare.com. In the left menu open **Storage & databases > Workers KV** > Create instance (namespace), called called `playforge-feedback-rl`.
4. **Worker.** **Compute > Workers & Pages** > Create application > Workers > start from "Hello World", name it `playforge-feedback`, Deploy, then **Edit code**, replace everything with the contents of `worker.js`, and Deploy.
5. **Settings** of the Worker > Variables and secrets: add **Text** (not Secret) `REPO` = `IdarLokkebo/PLAyForge-feedback`, add **Secret** `GITHUB_TOKEN` = the token. Bindings > Add > **KV namespace**, variable name `RL`, pick `playforge-feedback-rl`.
6. **Address.** Copy the Worker address and tell Claude; it goes in `js/feedback.js` as `RELAY`.

## Test it
`curl -X POST <address> -H "content-type: application/json" -d '{"kind":"note","title":"Test","text":"Hello"}'` should answer `Thank you` and a new issue appears in the private repository.

## What protects it
- At most 5 messages per sender per hour and 60 a day in total; then the Worker answers "try again later" and creates nothing.
- Length limits, a hidden field that robots fill in, and `@names` are made harmless so a message cannot ping people.
- The token only reaches one private repository and only for issues, so the worst case is junk issues, which you can delete.
- If the address ever gets abused: change the Worker's name or delete it, and ship an update with the new address.
