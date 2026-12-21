// Cloudflare Worker for blog.izs.me.
//
// Cloudflare serves the files in _site directly. This code runs only
// for the home page, and when no file matches the request path. It
// also runs on a timer, to start a build when a scheduled post comes
// due.
//
// DEPLOY_HOOK_URL is a secret. It is the URL of a Workers Builds
// deploy hook for the main branch.

// Old path to current URL. Built by src/redirects.njk.
import redirects from "../_site/redirects.json";
// Time in ms of the earliest post that the build left out because
// its date is in the future, or null. Built by .eleventy.js.
import nextPublish from "../_site/next-publish.json";

const lookup = (pathname) => {
  const path = pathname.replace(/\)$/, "").replace(/\/+$/, "");
  // /post/<tumblr id>/<any text> goes where /post/<tumblr id> goes
  const tumblr = path.match(/^\/post\/[^/]+/);
  return redirects[path] ?? (tumblr && redirects[tumblr[0]]);
};

// Some old links have a "%20" that is a part of the key.
const redirect = (pathname) => {
  try {
    return lookup(pathname) ?? lookup(decodeURIComponent(pathname));
  } catch {}
};

const media = async (request, env, key) => {
  const object = await env.MEDIA.get(key, { range: request.headers });
  if (!object) return;
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=315360000");
  if (!request.headers.has("range")) {
    return new Response(object.body, { headers });
  }
  const { size, range } = object;
  const offset = range.offset ?? size - range.suffix;
  const length = range.length ?? size - offset;
  headers.set(
    "content-range",
    `bytes ${offset}-${offset + length - 1}/${size}`,
  );
  return new Response(object.body, { status: 206, headers });
};

const notFound = async (url, env) => {
  const res = await env.ASSETS.fetch(new URL("/404", url));
  return new Response(res.body, { status: 404, headers: res.headers });
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") {
      // only cache for 1 hour, so that new posts show
      const res = await env.ASSETS.fetch(request);
      const headers = new Headers(res.headers);
      headers.set("cache-control", "public, max-age=3600");
      return new Response(res.body, { status: res.status, headers });
    }
    const to = redirect(url.pathname);
    if (to && to !== url.pathname) {
      return Response.redirect(new URL(to, url), 301);
    }
    return (
      (await media(request, env, url.pathname.slice(1))) ??
      notFound(url, env)
    );
  },

  async scheduled(_event, env) {
    if (nextPublish === null || Date.now() < nextPublish) return;
    const res = await fetch(env.DEPLOY_HOOK_URL, { method: "POST" });
    if (!res.ok) {
      throw new Error(`${res.status} ${await res.text()}`);
    }
  },
};
