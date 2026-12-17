# Switch on Binny Fadez online booking (about 5 minutes)

Do this signed in to **Binnyk110@gmail.com** (on a computer is easiest), so booking emails come from Binny's own Gmail.

1. Go to **sheets.new**. A blank Google Sheet opens. Name it "Binny Fadez Bookings".
2. In the menu click **Extensions > Apps Script**.
3. Delete everything in the code box, paste in all of `Code.gs`, and click the **Save** icon.
4. At the top, pick **setup** from the function dropdown and click **Run**.
   Google asks for permission: **Review permissions** > choose Binny's account > **Advanced** > **Go to (project name)** > **Allow**.
   (It's Binny's own script, so this is normal. It lets it write to the sheet and send emails.)
5. Click **Deploy > New deployment**. Click the gear icon and choose **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   Click **Deploy** and copy the **Web app URL** (ends in /exec).
6. Send that URL to Inaam. Once it's added to the site, bookings go live.

After that:
- Every booking appears as a new row in the Bookings tab of the sheet, and Binny gets an email.
- To cancel one, type **Cancelled** in its Status column. The time frees up on the website.
- If the hours or prices change, the site and the top of Code.gs both need updating.
