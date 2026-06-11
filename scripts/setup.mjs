#!/usr/bin/env node
/**
 * FlatWhiteHunt setup. Gets a fresh clone from zero to a working app.
 *
 *   npm run setup          interactive (one question, maybe zero)
 *   npm run setup -- --yes no questions, sensible defaults
 *   npm run seed           just the seeding instructions
 *
 * Zero dependencies beyond Node itself. Node 20.9+ required (Next.js 16).
 */

import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const YES = args.includes("--yes") || args.includes("-y");
const SEED_ONLY = args.includes("--seed");

// Minimal colour helpers (skipped when not a TTY).
const tty = process.stdout.isTTY;
const c = (code, s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = (s) => c(1, s);
const dim = (s) => c(2, s);
const green = (s) => c(32, s);
const yellow = (s) => c(33, s);
const red = (s) => c(31, s);

const say = (s = "") => console.log(s);

function header(title) {
  say();
  say(bold(`── ${title} ${"─".repeat(Math.max(2, 56 - title.length))}`));
}

/** Ask y/n. Returns the default on --yes, EOF (Ctrl-D), or no TTY. */
async function confirm(question, def = true) {
  if (YES || !process.stdin.isTTY) return def;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await new Promise((resolve) => {
      rl.on("close", () => resolve(null)); // Ctrl-D / Ctrl-C: take the default
      rl.question(`${question} ${dim(def ? "[Y/n]" : "[y/N]")} `, resolve);
    });
    if (answer === null || answer.trim() === "") return def;
    return /^y/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

function hasCommand(cmd) {
  const probe = spawnSync(cmd, ["--version"], { stdio: "ignore" });
  return probe.status === 0;
}

function printSeedInstructions(cliPresent) {
  header("Database: migration + demo seed");
  say("One migration file, one seed file. The seed gives you 24 demo flats");
  say("so the deck works before you configure any scraper.");
  say();
  if (cliPresent) {
    say(green("Supabase CLI detected.") + " From the repo root:");
    say();
    say(bold("  supabase link --project-ref <your-project-ref>"));
    say(bold("  supabase db push"));
    say(bold('  psql "$(supabase db url)" -f supabase/seed.sql'));
    say();
    say(dim("(`supabase db url` needs a linked project. If psql is not installed,"));
    say(dim("use the dashboard route below instead; it needs nothing locally.)"));
  } else {
    say(yellow("Supabase CLI not found.") + " Two options:");
    say();
    say(bold("  Option A: dashboard (no installs)"));
    say("  1. Open your project at https://supabase.com/dashboard");
    say("  2. SQL Editor, New query, paste ALL of:");
    say("       supabase/migrations/20260510000000_initial.sql   then Run");
    say("  3. New query again, paste ALL of:");
    say("       supabase/seed.sql                                then Run");
    say();
    say(bold("  Option B: install the CLI"));
    say("  npm i -g supabase   (or brew install supabase/tap/supabase)");
    say("  then: supabase link --project-ref <ref> && supabase db push");
    say('  then: psql "$(supabase db url)" -f supabase/seed.sql');
  }
  say();
  say(dim("Both files are idempotent. Running them twice is safe."));
}

async function main() {
  say();
  say(bold("FlatWhiteHunt setup"));
  say(dim("Tinder for couples to find a London flat. Let's get you swiping."));

  const cliPresent = hasCommand("supabase");

  if (SEED_ONLY) {
    printSeedInstructions(cliPresent);
    return;
  }

  // 1. Node version -----------------------------------------------------
  header("Node version");
  const [major, minor] = process.versions.node.split(".").map(Number);
  const ok = major > 20 || (major === 20 && minor >= 9);
  if (ok) {
    say(green(`✓ Node ${process.versions.node}`) + dim(" (Next.js 16 needs 20.9+)"));
  } else {
    say(red(`✗ Node ${process.versions.node} is too old. Next.js 16 needs 20.9+.`));
    say("  Install a newer Node (https://nodejs.org or `nvm install 22`) and rerun.");
    process.exitCode = 1;
    return;
  }

  // 2. .env.local --------------------------------------------------------
  header("Environment file");
  const envExample = path.join(root, ".env.example");
  const envLocal = path.join(root, ".env.local");
  if (existsSync(envLocal)) {
    say(green("✓ .env.local already exists.") + dim(" Leaving it alone."));
  } else if (await confirm("Copy .env.example to .env.local?", true)) {
    copyFileSync(envExample, envLocal);
    say(green("✓ Created .env.local") + dim(" (gitignored, never commit it)"));
  } else {
    say(yellow("Skipped. You'll need a .env.local before `npm run dev` does much."));
  }

  // 3. Which keys matter -------------------------------------------------
  header("Keys: what you actually need");
  say(bold("Required (3 vars, all from one free Supabase project):"));
  say("  NEXT_PUBLIC_SUPABASE_URL        Project URL");
  say("  NEXT_PUBLIC_SUPABASE_ANON_KEY   anon key");
  say("  SUPABASE_SERVICE_ROLE_KEY       service_role key (server only)");
  say(dim("  All three: supabase.com/dashboard, your project, Settings, API."));
  say();
  say(bold("Optional, per feature (the app runs without all of these):"));
  say("  NEXT_PUBLIC_MAPBOX_TOKEN        pin map           account.mapbox.com");
  say("  APIFY_TOKEN + actor ids         live listings     console.apify.com");
  say("  TRAVELTIME_APP_ID / _API_KEY    commute filter    docs.traveltime.com");
  say("  NEXT_PUBLIC_POSTHOG_KEY         analytics         posthog.com");

  // 4. Database ----------------------------------------------------------
  printSeedInstructions(cliPresent);

  // 5. Env sanity check (best effort, no judgement) ------------------------
  if (existsSync(envLocal)) {
    const env = readFileSync(envLocal, "utf8");
    const stillPlaceholder =
      /NEXT_PUBLIC_SUPABASE_URL=https:\/\/YOUR_PROJECT\.supabase\.co/.test(env);
    header("Status");
    if (stillPlaceholder) {
      say(yellow("Your .env.local still has the placeholder Supabase URL."));
      say("Paste in the 3 keys above before signing in will work.");
    } else {
      say(green("✓ .env.local looks edited.") + dim(" Assuming you know what you did."));
    }
  }

  // 6. Done ----------------------------------------------------------------
  header("Run it");
  say(bold("  npm run dev"));
  say();
  say("Then open http://localhost:3000, sign in with a magic link, create a");
  say("couple, and the deck is pre-loaded with 24 demo flats to swipe on.");
  say(dim("Full walkthrough: README.md. Deploy guide: DEPLOY.md."));
  say();
}

main().catch((e) => {
  console.error(red("Setup hit an error:"), e?.message ?? e);
  process.exitCode = 1;
});
