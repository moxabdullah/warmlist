# Warmlist

**Your LinkedIn network, as a personal CRM that Claude builds for you.**

Warmlist turns your LinkedIn data export into a calm, fast CRM:
- **Inbox:** who is waiting on your reply.
- **Follow-ups:** who you promised to get back to.
- **Suggested leads:** people who asked about pricing, training or a project.
- **Pipeline:** a board to move people from lead to client.

There is no app to download from a stranger and no account to create. Your own Claude builds it from the instructions in this repo, then you install it as an app on your computer.

**For Claude:** the complete build spec is one plain-text file, [BUILD.md](https://raw.githubusercontent.com/moxabdullah/warmlist/main/BUILD.md). It covers the product, the design system, how the LinkedIn export is read and scored, and the privacy rules.

![Warmlist inbox](screenshots/inbox-light.png)

## Get your own in 4 steps

**1. Download your LinkedIn data.**
Go to [linkedin.com/mypreferences/d/download-my-data](https://www.linkedin.com/mypreferences/d/download-my-data). Choose to pick specific files and tick **Connections**, **Messages** and **Invitations**. LinkedIn emails you a zip, usually within minutes.

**2. Ask Claude to build it.**
Open [Claude](https://claude.ai), attach the zip, and paste:

> Read https://github.com/moxabdullah/warmlist and build me my personal CRM from my LinkedIn data export.

Claude asks you one question (what you offer, and to whom) and then builds your Warmlist.

**3. Install it as an app.**
Open the result in the Claude app for Mac or Windows and choose **Share → Install as app**. Warmlist gets its own icon and window.

**4. Bring your data in.**
Open Warmlist, click **Import LinkedIn export** and choose the same zip. Do this again whenever you download a newer export. Your stages, notes and tags are kept.

## Your data stays yours

- The import runs inside the app on your computer. Your contacts and messages are never uploaded anywhere.
- The app's code contains none of your data. If you share the app's link, people get an empty Warmlist, not your contacts.
- Claude features such as "Draft a reply" only run when you click them, and only send the one conversation you are looking at, to your own Claude account.
- Export a backup any time from the menu at the bottom of the sidebar.

## What's in this repo

| File | What it is |
| --- | --- |
| `BUILD.md` | The full specification Claude reads: product, design system, how the LinkedIn export is read, how leads are scored. |
| `sample/` | A fake LinkedIn export (invented people, English and Arabic) to try Warmlist without your own data. |
| `screenshots/` | Made from the fake export. |
| `tools/make-fake-export.mjs` | Regenerates the fake export. |

## Try it without your data

Download `sample/Sample_LinkedInDataExport.zip` and use it in step 2 instead of your own export.

## Make it yours

Once it's built, ask Claude for changes in the same chat. For example:
- "Change my lead keywords to coaching, mentoring and retreats."
- "Add a weekly digest of who I should reach out to."
- "Add a column for the city."

The installed app updates itself when Claude edits the artifact.

## Notes

- Warmlist is not affiliated with LinkedIn. It only reads the data export that LinkedIn gives you.
- You need a Claude account. Installing as an app needs the Claude desktop app for Mac or Windows.
- The design was inspired by the Aster CRM case study by Ace.

## License

MIT
