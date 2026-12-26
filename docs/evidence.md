# Evidence

The detail behind the [README](../README.md): what was tested, what was corrected, what is still unknown and how agents were used. The four checked-in guides are Slack, Shopify, Zoho and Swiggy. Linear and HubSpot are separate live guides, made on the public site. Linear was corrected after scoring. HubSpot is unedited. Everything here happened on or before 25 December 2026.

## What was tested

| What | How | Result |
|---|---|---|
| Slack, steps 1 to 4 | For real, in one new free workspace | Worked. About 18 minutes for a very small test app, with the test script written beforehand |
| Slack, step 5 | We read the public launch checklist | Nothing was ticked or activated |
| Slack, steps 6 and 7 | Not tried | These cover getting 10 active workspaces and submitting to the Marketplace |
| Linear, steps 1 and 2, and part of steps 3 and 6 | For real, in one free workspace | Worked. See [Linear setup](#linear-setup) |
| Shopify, Zoho, Swiggy and HubSpot setup | Not tried | These guides come from documentation |
| Research with the real AI | Full runs for Slack, Shopify, Zoho and Swiggy, on our own computer | All four produced a guide, and all four needed corrections |
| Checking facts in the Zoho and Swiggy runs | Counted from the saved run records | 112 facts saved (Zoho 58, Swiggy 54) and none rejected, by the quote check or the meaning check. Five were narrowed to match their quotes. A second look at the pages added 3 more in each run. Both guides still needed [corrections](#corrections) |
| Finding an app by name | Five real searches | See below |
| Limits and failure messages | Made-up replies, on real pages and in automated tests | Each limit stopped the run with a clear message |
| Live research on the public site | Two real runs, for Linear and HubSpot | Both finished with a Partial guide. See below |
| Fresh page reads | The HubSpot run | All 6 pages it opened were read fresh. All were official. No developer report has been read fresh, and the fallback to a saved copy hasn't been used in a real run |
| Other fixes made after those runs | Made-up replies only | Worked |
| Installing the project | A fresh copy on the same computer, with no keys | Installed, built and opened |
| Provider approval | Never requested | Unknown |

About 14 of the 18 minutes in the Slack test were spent waiting on steps that needed a person. Some of that was Claude's mistake: twice it left the wrong tab in front. The exact time was 17 min 45 s, from sign-in to reading the launch checklist. The OAuth test script was written before the clock started, so it is not included.

Our test app asking for permission in Slack:

<img src="images/slack-permission-screen.jpg" alt="Slack's permission screen for the test app, asking to send messages" width="380">

### Linear setup

On Dec 25, 2026, in one free workspace. It took about 27 minutes from start to a passing result. About 2.5 of them were the assistant working. The rest was Abhinav's steps and time between messages, including about 9 minutes after Claude's browser blocked localhost. It used a throwaway script, so it doesn't prove the 1 to 4 hour estimate and can't be compared with Slack's 18 minutes.

- **Tried, and worked:** a pre-filled link to create the app (step 1), sign-in with the read scope and PKCE and no client secret (step 2), one token refresh (step 3), and the Public setting (step 6). The form says a developer URL is "Required for public applications."
- **Not tried:** scope changes, steps 4, 5 and 7, a second workspace, and sign-in with the client secret.
- **Still unknown:** whether Linear reviews public apps. It marked ours Publicly available as soon as we saved the setting, and showed no review step. We didn't try installing it from another workspace, and Linear's pages don't say.

### The two public runs

Both were on Dec 25, 2026, and both guides are Partial. Claude scored each one against the provider's live pages before any edits. No person has checked the scores.

| | Linear | HubSpot |
|---|---|---|
| Time | 2 min 26 s | 2 min 36 s |
| Cost with the name lookup | $0.618 | $0.702 |
| Score | 4.5 of 5 | 4 of 5 |

The five answers were the first step, whether you need your own app, whether approval is needed, the approval wait and the main blocker. Some correct answers were "unknown".

#### Linear

The half point was lost because the top of the guide showed no developer portal. The incomplete scope list was not part of the score. We have since corrected this guide, and its page lists every change.

| What went wrong | Why | What we changed |
|---|---|---|
| The scope list was incomplete. It lacked `write`, `issues:create` and `comments:create` | The AI saved only the start of the list | The AI is now asked which scopes an app can request, as a 16th question. A guide says its list may be incomplete unless nothing seems to be missing |
| The developer portal was blank | The AI left it out, though step 1 had the link | Code now uses the official link from the step that creates the app |
| 6 real facts were rejected | Our quote check didn't recognize the "•" bullet | It does now. All 6 quotes pass |
| Some official pages were old copies, one from June 12, 2026 | We accepted saved copies | We ask for fresh pages. If that fails, we use the saved copy and show its date |
| Two GitHub pages failed with "too many requests" | We were refused, and didn't try again | Nothing. An old copy of a developer report doesn't count |

Both pages that were asked for fresh in the Linear run failed. The later HubSpot run read all 6 of its pages fresh and kept all 48 facts it found. The other fixes are tested only with made-up replies.

#### HubSpot

Half a point was lost on the first step, because the guide showed no developer portal and left out the `hs project create` command. Half was lost on the main blocker, because none was named. The second is a judgment call: up to 25 installs work without a review, and more need one. "Up to 74 days" for approval is our sum of HubSpot's 10 business days and 60 days.

| What the run did | Result |
|---|---|
| Pages | 10 chosen, 6 opened, 0 failed. The spending limit stopped the other 4 |
| Pages the limit stopped | 2 official pages and 2 developer reports |
| Reads | All 6 fresh. No saved copy was used |
| Facts | 48 found and kept, 0 rejected. One was narrowed to match its quote |
| Second look | The limit left no room to look again for 3 of the writer's own questions |

**No scope list.** The guide says scopes are unknown, although 5 of the 6 pages link to HubSpot's scope list. The run never opened it. The guide's saved text is unedited, but its page now shows that link.

Since this run, a guide also names a main blocker when only the wider launch needs a review, lists the developer portal under Still unknown when we have no link, and doesn't count certification as a way to launch. This is tested only with made-up replies.

### Name searches

Saved guides were skipped, so Swiggy was really looked up. The five searches cost $0.0106 in total.

| Name | Sites offered, in order |
|---|---|
| Swiggy | Developer site `mcp.swiggy.com`, then main site `swiggy.com`, which we could not read |
| Notion | Main site `notion.com`, then developer site `developers.notion.com` |
| Razorpay | Main site `razorpay.com` |
| Linear | Main site `linear.app` |
| Mercury | `mercury.com` and its developer site `docs.mercury.com`, then `mercuryinsurance.com` and `mercurycards.com` |

Since then, a company's main site and developer site are offered as one choice, because research on the main site covers both. This change was tested only with made-up sites.

## Do you need your own OAuth app?

Each guide answers this before the setup steps, because the answer can make them unnecessary. With a Composio managed app, Composio has already registered the OAuth app. You may still want your own, for example to show your own name on the permission screen or to ask for other permissions.

| Provider | Managed app in Composio's directory on 24 December 2026 |
|---|---|
| Slack | Yes |
| Shopify | No, so you need your own |
| Zoho | Yes |
| Swiggy | No entry found |

## One fixed form did not suit every provider

A form with one app to create, one client secret, one approval answer and one waiting time does not fit all four. Slack has two review stages. Zoho has several products with different rules. Swiggy has no app to create, because the client registers itself. So a guide holds separate answers for each product and each way of sharing.

## Corrections

This list covers every correction logged in the guides that changed a fact or an instruction, in short form. Three changes are logged in all four guides and listed once, under The product itself: setup times, the difficulty rating and open questions. Wording-only edits are left out: 7 for Slack, 5 for Shopify, 4 for Zoho and 6 for Swiggy. Each guide page shows every change, with the full before and after wording.

### Slack (24)

1. The manifest example listed an optional permission in a way Slack rejected.
2. The guide did not say that posting to channels the app has not joined also needs `chat:write`.
3. HTTPS was listed as a prerequisite for every redirect address. `http://localhost` worked in our own workspace.
4. The same HTTPS wording was corrected in step 3.
5. The HTTPS rule is now worded as what Slack's OAuth page says, because our test showed it is not enforced for `http://localhost`.
6. With a manifest link, creating and installing the app are one action, not two.
7. Slack also creates an app-level token, which the guide did not mention.
8. The install step now says the app may already be installed.
9. The four items on the public launch checklist were unknown. They are now listed.
10. Whether own-workspace use needs a review is still unknown, but the guide now says Slack did not ask for one in our test.
11. Approval time was one long total. It is really two stages. See 24.
12. The token address and the place to find the client ID were missing.
13. Whether access tokens expire was missing. They do not, unless you turn on token rotation.
14. The format of a manifest link was missing.
15. The 10-workspace rule left out an exemption, and the need to stay at 10 during the review.
16. The minimum was given as 5 active workspaces. A newer Slack source says 10.
17. The place to find the client secret was missing.
18. The HTTPS rule for other request addresses left out that it applies only when other workspaces can install the app.
19. The main blocker was the 10-workspace rule, and was changed to say that some workspaces limit which apps people can install. See 23.
20. That blocker included our own conclusion about reaching 10 workspaces. It now says only what Slack says.
21. The approval wait and extra launch time did not say they are for a Marketplace listing.
22. The landing page, support page and privacy policy needed for a listing were missing.
23. The main blocker is 10 active workspaces again, now labelled "for a Marketplace listing". An install limit affects only some workspaces, so it is listed under Blockers.
24. The approval wait has a combined total again: up to about 12 weeks, labeled as our sum. We removed one earlier because Slack doesn't publish a total. Two separate times were hard to plan with, so it's back, with Slack's own times still shown.

### Shopify (12)

1. Whether custom distribution needs approval was unknown. Shopify does not require it, but some data and permissions still need approval.
2. The authorization and token addresses were missing.
3. How to request customer data and restricted permissions was missing, because our saved page was cut off.
4. How long offline tokens last was missing. It is 1 hour, with a 90-day refresh token.
5. The rule on expiring tokens was too narrow. It covers all apps created on or after 1 December 2026.
6. Shopify's limits on submitting new apps were missing.
7. The community estimate did not say that its reports mix first reviews with final approvals.
8. What an AI assistant can do was generic in two steps. The testing step now uses Shopify's own checks, and the distribution step no longer lists anything.
9. The registration fee was unknown. It is a one-time $19 per Partner account, and isn't needed for custom apps for a single merchant.
10. Submitting for review counted as two types of work. It is now review material only.
11. "Plan for about 30 days" did not say it is only for App Store apps.
12. A forum report from November 30, 2026 was marked resolved. All 3 reviews were rejected and the post gives no ending, so its outcome is now unknown. The estimate did not change.

### Zoho (22)

1. Self Client was described for any account. The source is only about Zoho Calendar.
2. A console address was removed because the quotes did not show it.
3. The same address was removed from the Zoho People step.
4. Advice to request only the permissions you need was removed because the quotes did not say it.
5. "By default" was lost from the rule on client secrets, so an option looked fixed.
6. Steps, approval answers, waits and blockers did not say which Zoho product they apply to.
7. Private installation links apply only to Zoho CRM.
8. The public listing option is for Zoho CRM extensions.
9. The 24 to 48 hour review time applies only to Zoho CRM extensions.
10. The one-week review time applies only to Zoho Commerce.
11. The limit of 20 refresh tokens comes from Zoho People and was not confirmed for other products.
12. The CRM and Commerce publishing processes had been merged.
13. Two reviews run by different Zoho teams had been merged.
14. The summary now names the products its review times apply to.
15. Internal wording such as "the claims do not say" was replaced.
16. The main blocker was Multi-DC, which the developer controls. It is now that we couldn't confirm whether Zoho must approve your app.
17. The Multi-DC step did not say clearly who needs it.
18. Submitting an extension counted as two types of work. It is now review material only.
19. Whether redirect URLs can use `http://` was unknown. They can.
20. How long refresh tokens last was unknown. In Zoho CRM they last until the user revokes them.
21. Whether there is a fee was unknown. Listing an extension is free.
22. The Marketplace review time was shown as 24 to 48 hours. Zoho's own pages disagree, from 24 hours to 3 weeks.

### Swiggy (26)

1. Form addresses were removed because the quotes did not show them. They were later added back as links from Swiggy's own page.
2. A repository name was removed because the quote did not show it.
3. A statement linking automatic registration to production access was removed because the quotes did not say it.
4. The app was called `mcp.swiggy.com` instead of Swiggy.
5. The summary did not say that the cost of going live is unknown.
6. The developer portal link went to the application page, which is only for going live.
7. The client ID and secret were listed as unknown. There are none to look up, because the client registers itself.
8. After a 401 error, the guide said to sign in again. Swiggy's sign-in page says to try a refresh first.
9. What to have ready was listed as unknown, although Swiggy publishes a list.
10. The application step had no links to the two forms.
11. What to prepare left out three items, such as a technical contact.
12. One developer's report of a long wait is now also shown beside the unknown approval time.
13. The enterprise wait of "typically 4+ weeks" was missing.
14. What enterprises must prepare was incomplete.
15. Open questions now say what Swiggy does publish and what is still missing.
16. Composio's directory was searched for the address. It is now searched for "Swiggy", and there is still no entry.
17. The approval time for individual developers was shown as not published. Swiggy's FAQ says "The whole process typically takes a couple of weeks." It does not say who that covers. Found in AI-assisted review.
18. The staging step only said to coordinate with Swiggy. It now says which address to email, and why.
19. One developer's long wait was shown as unresolved. It took about 10 weeks after signing, partly because of an unfinished e-signature, and was resolved in October 2026.
20. The blocker about production sign-in now gives that outcome, and what to confirm with Swiggy.
21. Swiggy's pages disagree on testing before approval. This is now shown beside the test app time and in step 1.
22. Applying for production access counted as filling in a setting. It is now review material.
23. Watching the rollout counted as work. The 48 hours on staging and the 24-hour rollout are now shown separately as waiting.
24. Another Swiggy page gives enterprises 2 to 4 weeks for onboarding. This is now shown beside "4+ weeks".
25. The guide said you register your own Swiggy app. The client registers itself, so there is no app to create.
26. The Approval list showed "a couple of weeks" beside individual developers without saying that Swiggy doesn't say who it covers.

### The product itself

- **Setup times:** they were separate AI estimates, not all based on the same thing. The AI now picks only the type of work, and code sets the time from one fixed table.
- **Difficulty rating:** it had no written rule, so it was removed.
- **Open questions:** they were listed only at the end. Each is now also shown in the step it affects.
- **Main blocker:** each guide picked its own. One written rule now decides it. The rule was later narrowed to what stops everyone, not only some users, and now also covers a wider launch that needs a review.
- **Old copies of developer reports:** the Swiggy report was resolved after we copied it. Forums and issue trackers are now fetched fresh, and old or undated reports are left out of waiting times.
- **Composio lookup:** the Zoho page said Composio had no entry for Zoho, but the lookup had never run. Zoho is listed. Now every new app is looked up, and a failed check says "We could not check".
- **Waits with no upper limit:** "typically 4+ weeks" was dropped. Now it is kept, and shown only for the group the source names.
- **Automatic registration:** a missing client ID or secret was counted as a gap even when the client registers itself. Now the guide explains the registration.

### Who checked them

- **Found in the Slack setup test:** 10 of Slack's corrections.
- **Found in AI-assisted review:** corrections found by Claude after a run. They carry that label on the page.
- **Checked by Abhinav:** five claims, where Abhinav opened the source personally. Two are about Slack, one about Shopify, and two about Zoho, one of which is its Composio entry.

Everything else was checked by code and by Claude, not by a person. Nobody has confirmed reading a whole guide yet, so every guide says so at the top, including Linear and HubSpot.

## How Swiggy got its name

Swiggy's main site refuses our tool, and we did not try to get around that. For the research run, Abhinav entered `mcp.swiggy.com`, Swiggy's developer site, instead of the name. Its front page asks for a sign-in, so our tool found no name there and called the guide `mcp.swiggy.com`. We corrected it to "Swiggy" from the publisher name on its own pages.

That run did not test finding Swiggy by name. We fixed name search afterwards for every app and tested it separately, as shown above. There is no code written only for Swiggy.

## What we could not verify

- **Slack:** whether using an app only in your own workspace needs a review. Slack did not ask for one in our test.
- **Shopify:** an official review time. Developers report about 10 days to 3 weeks.
- **Linear:** whether it reviews public apps.
- **HubSpot:** whether apps shared only with listed accounts need approval, and which scopes an app needs.
- **Zoho and Swiggy:** whether every way of sharing an app needs approval.
- **Swiggy:** whether production access has a fee, which applicants its "couple of weeks" covers, and whether its servers can be called before approval. Its own pages disagree on the last one.

Each guide has its own full list under "Still unknown".

## Checks before publishing

Claude ran the [publishing checklist](publishing-checklist.md) on all four guides on 25 December 2026. Guides made by visitors don't go through it.

## How agents were used

**Building it.** Claude Code wrote the code. Abhinav directed the product decisions, including the status rules, spending limits, evidence labels and which apps to cover.

**Inside the product.** Claude Sonnet 5.6 does these jobs in order:

1. Suggests sites for a name. A person then confirms one.
2. Searches the confirmed site and reads its pages.
3. Pulls out claims, each with a quote.
4. Checks each claim against its quote, and narrows or drops the ones that go too far.
5. Looks again through the saved pages for missing answers.
6. Writes the guide, which is then checked against its sources.

Fixed code decides which sites can be read, how much can be spent, whether a quote is really on the page, and the guide's status.

**In the Slack test.** Claude prepared the app's settings, wrote and ran the OAuth test and sent the test message. Abhinav signed in, created the workspace and the app, allowed access, and copied the client secret into a private file. Claude never read or typed the secret.
