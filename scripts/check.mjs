// Checks the built site for the files and markup the landing page depends on.
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "_site");
const failures = [];

function fail(message) {
  failures.push(message);
}

async function read(rel) {
  return fs.readFile(path.join(site, rel), "utf8");
}

const index = await read("index.html");
if (!index.startsWith("<!DOCTYPE html>")) fail("index.html is missing the doctype");
if (!index.includes('<html lang="en">')) fail('index.html is missing lang="en"');
if (!index.includes('name="description"')) fail("index.html is missing a meta description");
if (!index.includes('rel="canonical" href="https://hannahball.com/"')) {
  fail("index.html canonical is not https://hannahball.com/");
}
if (!index.includes('property="og:image" content="https://hannahball.com/images/og-image.jpg"')) {
  fail("index.html is missing the Open Graph image");
}
if (index.includes("jqueryui") || index.includes("jquery-ui")) fail("index.html still loads jQuery UI");
if (index.includes("bootstrap.min.js") || index.includes("popper.min.js")) {
  fail("index.html still loads Bootstrap JS");
}
if (index.includes("css/font-awesome.css")) fail("index.html still loads the local Font Awesome CSS");
if (index.includes("Mr+De+Haviland") || index.includes("Mr De Haviland")) {
  fail("index.html still requests Mr De Haviland");
}
if (!index.includes("https://www.linkedin.com/in/hannah-ball22")) {
  fail("LinkedIn link is not https");
}
if (index.includes("http://www.linkedin.com")) fail("LinkedIn link is still http");
if (!index.includes("jquery/1.8.3/jquery.js")) fail("flipbook jQuery 1.8.3 was removed");

const css = await read("css/flipbook.style.css");
if (css.includes("grid.jpg")) fail("flipbook CSS still requests grid.jpg");

try {
  await fs.access(path.join(site, "css/font-awesome.css"));
  fail("local Font Awesome CSS was published");
} catch {
  // expected: the CDN copy is the one stylesheet
}

for (const file of ["robots.txt", "sitemap.xml", "404.html", "mp3/turnPage.mp3", "images/og-image.jpg"]) {
  try {
    const stat = await fs.stat(path.join(site, file));
    if (stat.size === 0) fail(`${file} is empty`);
  } catch {
    fail(`${file} is missing from _site`);
  }
}

const manifest = JSON.parse(await read("site.webmanifest"));
if (manifest.name !== "Hannah Ball" || manifest.short_name !== "Hannah Ball") {
  fail("site.webmanifest name is not Hannah Ball");
}

const notFound = await read("404.html");
if (!notFound.startsWith("<!DOCTYPE html>") || !notFound.includes("Hannah Ball")) {
  fail("404.html is not the branded page");
}

const robots = await read("robots.txt");
if (!robots.includes("Sitemap: https://hannahball.com/sitemap.xml")) {
  fail("robots.txt is missing the sitemap URL");
}

const sitemap = await read("sitemap.xml");
if (!sitemap.includes("<loc>https://hannahball.com/</loc>")) {
  fail("sitemap.xml is missing the homepage");
}

const sound = await fs.stat(path.join(site, "mp3/turnPage.mp3"));
if (sound.size < 1000) fail("page-turn sound is unexpectedly small");

const limits = [
  ["images/safari-pinned-tab.svg", 200 * 1024],
  ["images/wavy-background.jpg", 280 * 1024],
  ["images/android-chrome-512x512.png", 80 * 1024],
];
for (const [file, max] of limits) {
  const size = (await fs.stat(path.join(site, file))).size;
  if (size > max) fail(`${file} is ${size} bytes, over the ${max} byte budget`);
}

const toml = await fs.readFile(path.join(root, "netlify.toml"), "utf8");
if (!toml.includes('Link = "<https://hannahball.com/>; rel=\\"canonical\\""')) {
  fail("netlify.toml is missing the https canonical header");
}
if (/Link\s*=\s*"<http:/.test(toml)) fail("netlify.toml still publishes an http canonical");
if (!toml.includes("application/manifest+json")) fail("netlify.toml does not set the manifest content type");

if (!/window\.FLIPBOOK_PAGES/.test(await read("js/books.js"))) {
  fail("js/books.js was not generated");
}

if (failures.length) {
  console.error(failures.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}
console.log("check ok");
