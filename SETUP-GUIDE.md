# My Bakery ERD Lab: setup guide

Students open the lab from the **GitHub Pages link** (https://m-14300838-dhiyadamia.github.io/lab-8-database/). That page is `index.html` in the GitHub repo. It sends answers to your Google Apps Script, which saves them in your Google Sheet and does all the marking. The answer key stays in Apps Script and is never on the GitHub page.

In Apps Script you need **Code.gs** and **AnswerKey.gs**. An `Index` HTML file there is optional: keep it if you also want the old Apps Script link to show the lab. Setup takes about 10 minutes and you only do it once.

**If the Web app URL ever changes** (for example you make a new deployment instead of a new version), put the new URL in `API_URL` near the top of the script in `index.html` on GitHub.

## Lecturers and PINs

In the Google Sheet, click **🧁 Lab 8 → Set up / repair the tabs** once and a **Lecturers** tab appears with three columns: *Lecturer name*, *PIN*, *Sections* (for example `Sec 1, Sec 2, Sec 3`). Type each lecturer's PIN in column B yourself. The PINs stay in your Google Sheet only: they are never in the web page or on GitHub. A lecturer who signs in with their PIN sees only their Sections (unless LECTURER_SEE_ALL is ticked), and their name goes on the PDF report cover for those Sections. The main `LECTURER_PIN` in Settings still opens every Section (admin).

## 1. Create the Google Sheet
1. Go to sheets.google.com and create a blank sheet. Name it, for example, *Lab 8 Submissions*.
2. Click **Extensions → Apps Script**. A new tab opens with a file called `Code.gs`.

## 2. Paste the three files
1. In `Code.gs`, delete everything, then paste all of **Code.gs**.
2. Click **+** (next to *Files*) → **Script**. Name it `AnswerKey` and paste all of **AnswerKey.gs**.
3. (Optional) Click **+** → **HTML**. Name it `Index` (exactly, with a capital I) and paste all of **index.html** from GitHub.
4. Click the **Save** icon.

## 3. Publish it as a web app
1. Click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* → **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. If your students sign in with university Google accounts, you can pick *Anyone within your university* instead.
4. Click **Deploy**, then **Authorize access**. Choose your Google account. If you see "Google hasn't verified this app", click **Advanced → Go to (project name)** → **Allow**. This is your own script, so this is safe.
5. Copy the **Web app URL** and put it in `API_URL` in `index.html` on GitHub. Give students the GitHub Pages link.

The first time anyone opens the link, the **Submissions** and **Settings** tabs are created in your sheet automatically.

## 4. Control the lab from the Settings tab
| Setting | What it does |
|---|---|
| LAB_OPEN | Tick to let students start and submit. Untick to close the lab. |
| RELEASE_ANSWERS | Keep it unticked during the lab. Tick it after the lab so students can see their mistakes and the model answer. |
| SHOW_LEADERBOARD | Tick to show the class top 10 to students. |
| TOTAL_MINUTES | Total time for the whole lab, ERD and schema together (90 = 1 hour 30 minutes; the 2-hour lab also has 10 minutes for the tutorial video before Mission 1). The clock starts when a student starts Mission 1 and is recorded on the server, so refreshing or changing computer does not reset it. At 0 the work is submitted automatically. Put 0 for no timer. |
| FK_JUSTIFY | How many foreign keys each student must justify (in their own words) before they can submit Mission 2. Default 2. Put 0 to turn it off. |
| LECTURER_SEE_ALL | Untick (default): each lecturer sees only their own Sections. Tick: every lecturer sees all Sections. |
| LECTURER_PIN | PIN for the lecturer dashboard on the web page. **Change it from 1234.** |

You can also flip these switches from the **Lecturer dashboard** link at the bottom of the web page, or from the **🧁 Lab 8** menu in the sheet. Reload the sheet once to see the menu.

## 5. The answer key and marking scheme
`AnswerKey.gs` holds your official answer and marking scheme (full marks 50 = ERD 33 + explain answers 1 + relational schema 15 + FK justifications 1):
- `marking`: marks per item for each category. Regular entities 10 × 0.4, composite entities 4 × 0.75 (a plain M:N diamond on the right pair gets half), attributes 39 × 0.5 (including the parent keys on composite entities), relationships 6 × 0.5, cardinality 6 × 0.5, optional circles 5 × 0.1, schema tables: correct columns 15 × 0.5 and correct PK and FK 15 × 0.5, foreign key justifications 2 × 0.5 and explain-your-choice answers 2 × 0.5. The number of items is counted from the answer key automatically.
- How the justifications are marked (instantly, by the system): a **foreign key justification** gets 0.5 when the chosen column really is a foreign key of that table and the sentence names the table it references (for supervisor_code that is WORKER, set in `fkRefs`). An **explain-your-choice answer** gets 0.5 when it was typed, not pasted, has at least 10 words, names an entity, table or attribute from the case study and uses ERD or schema ideas (one/many, keys, tables...). You still read every answer on the dashboard and in the PDF report. Keep the FK_JUSTIFY setting at 2.
- `entities`, `relationships`, `schema`: the model answer
- `strictAttributes`: when true, a key attribute must be underlined and skill must be a double oval to get the mark
- `penaliseExtras`: when true, each wrong entity, attribute, relationship, circle, table or column cancels one correct one, so students can't add everything to collect marks. When false (Lab 8 since 16 Dec 2026), answers that are not in the scheme get no marks but take nothing away
- `compositeMN`: how an M:N relationship must be drawn. `'half'` (current): a composite entity (diamond inside a box, 1 next to each entity, M next to the composite) gets the full 1 mark, a plain M:N diamond on the right pair gets 0.5. The parent keys on the composite entity are marked as attributes (underlined). `'required'` gives the plain diamond 0, `'either'` accepts both. Students get no hint: they choose **+ Composite entity** themselves.

If you edit it, click **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy** (this keeps the same URL) so students get the update. Then use **🧁 Lab 8 → Re-mark all submissions** to re-mark anyone who already submitted.

## 6. During and after the lab
- Students sign in with their name, matric number and class. Each matric number can submit once.
- Their work is saved in the browser as they go, so a page refresh doesn't lose anything.
- When the 90 minutes run out, the student's work is submitted automatically, whichever mission they are on.
- After submitting they see only their mark. When you tick RELEASE_ANSWERS, they open **Check my result** to see their marked ERD, the model ERD and the model schema.
- On the web **Lecturer dashboard**, click a student and choose **View this student's ERD and schema** to see their own ERD (marked) and tables, any time. You can download the ERD as an image or print / save as PDF. Their foreign key justifications are shown there and in the Excel file.
- **PDF lab reports** (follows the faculty Lab Report Template): click **⚙ Report details** once to enter your name, semester and session for the cover page. Then click **⬇ PDF reports (ZIP)** to download a ZIP with one PDF per student (the section shown, or all sections in folders), or click a student and choose **⬇ PDF report** for one student. Each report has the cover page, the student's ERD, relational schema, foreign key justifications, own-words explanations, all marks and the integrity check. Reports are for lecturers only.
- On the web **Lecturer dashboard**, pick a **Section** to see only that section (stats, mistakes, integrity, list). **⬇ Download Excel** saves the submissions shown (one section or all) as an .xlsx file to share with other lecturers.
- Use **🧁 Lab 8 → Refresh Dashboard tab** to get a weakest-topics chart inside the sheet, for your discussion session.

## Integrity check (AI and cheating signs)
Each submission gets an **Integrity** level in the Submissions tab and on the dashboard: **Green** (nothing unusual), **Yellow** (a few signs) or **Red** (strong signs). The page records:
- leaving the lab page or switching tabs, and for how long
- leaving fullscreen (the lab pauses until the student goes back)
- copy, paste and right-click attempts (these are blocked)
- browser automation software and clicks made by a script instead of a person
- mouse patterns: drags that jump straight into place, clicks with no mouse movement, clicks timed too evenly
- a high mark in very little time
- two short "explain your choice" questions, answered in the student's own words, with pasting blocked and typing speed checked

The **Integrity flags** column says why a student was flagged, and **Explanations** holds their answers. Click a student on the dashboard to see both. These are signs to look into, **not proof**. No tool can detect AI use with certainty, so a short chat with the student during discussion is still the best check. If Google's page does not allow fullscreen on some computers, the lab simply carries on and records that.

## Good to know
- If you edit any file later, publish a **New version** as in step 5. Until you do, the link keeps the old version.
- To run the lab again for another class, rename or clear the **Submissions** tab.
- If you set up an older version, the old Submissions tab is renamed "Submissions (old …)" automatically and a new one is created.
- Review is protected by name plus matric number. Students who know a friend's name and matric number could see that friend's review.
