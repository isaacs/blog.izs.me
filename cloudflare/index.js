// Cloudflare Worker. On each cron trigger, start the deploy workflow
// on GitHub. The workflow builds main, and deploys when a post has
// come due.
//
// GITHUB_TOKEN is a fine-grained token for this repo, with read and
// write access to Actions.

const url =
  "https://api.github.com/repos/isaacs/blog.izs.me/actions/workflows/deploy.yml/dispatches";

export default {
  async scheduled(_event, env) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: "application/vnd.github+json",
        "user-agent": "deploy-cron",
      },
      body: JSON.stringify({ ref: "main" }),
    });
    if (!res.ok) {
      throw new Error(`${res.status} ${await res.text()}`);
    }
  },
};
