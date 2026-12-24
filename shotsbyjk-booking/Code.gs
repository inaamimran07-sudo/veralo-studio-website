/**
 * ShotsByJK booking backend (Google Apps Script, free), run on the Veralo Studio Google account.
 * Saves each request to a Google Sheet and emails a copy to the customer and to CONFIG.OWNER_EMAIL.
 * Paste site/pricing.js into a second file in the project (Prices.gs) so prices are worked out from one list.
 * To confirm a booking, type Confirmed in its Status column; clashing requests are then refused.
 */
const CONFIG = {
  SHEET_ID: '',                              // bookings spreadsheet
  OWNER_EMAIL: 'veralostudio@gmail.com',     // test inbox. Change to JK's email only once JK agrees.
  SHOP_NAME: 'ShotsByJK',
  SHEET: 'Bookings'
};
const HEAD = ['Requested at', 'Date', 'Start', 'Ends', 'Service', 'Breakdown', 'Total', 'Name', 'Phone', 'Email', 'Place', 'Notes', 'Status'];

function sheet_() {
  const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  let sh = ss.getSheetByName(CONFIG.SHEET);
  if (!sh) { sh = ss.insertSheet(CONFIG.SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
const toM_ = t => { const p = String(t).split(':'); return +p[0] * 60 + +p[1]; };
const hm_ = m => ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2);
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const cell_ = v => v instanceof Date ? Utilities.formatDate(v, 'Europe/London', v.getFullYear() < 1900 ? 'HH:mm' : 'yyyy-MM-dd') : String(v);
const esc_ = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// A leading = + - or @ would be read as a formula by the sheet
const safe_ = s => /^[=+\-@]/.test(s) ? "'" + s : s;

function doGet() { return out_({ok: true}); }

function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ok: false, error: 'Bad request.'}); }
  const clean = (v, n) => String(v || '').trim().slice(0, n);
  const name = clean(b.name, 60), phone = clean(b.phone, 20), email = clean(b.email, 80), place = clean(b.place, 120), notes = clean(b.notes, 500);
  const svc = JK.services.find(s => s.id === b.service);
  if (!svc) return out_({ok: false, error: 'Choose a service first.'});
  if (!name || !place || phone.replace(/\D/g, '').length < 10 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return out_({ok: false, error: 'Please fill in your name, number, email and where the shoot is.'});
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !/^\d{2}:\d{2}$/.test(b.time || '')) return out_({ok: false, error: 'Please pick a date and time.'});
  if (b.date <= Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd')) return out_({ok: false, error: 'Please pick a later date.'});

  const q = jkQuote(b);
  // Hourly shoots last the hours booked. Sessions and matches are held for 2 hours plus any extra.
  const hours = svc.hourly ? Math.max(1, Math.min(12, +b.hours || 1)) : 2 + Math.max(0, Math.min(8, +b.extraHours || 0));
  const start = toM_(b.time), end = start + hours * 60;
  const total = (q.from ? 'From £' : '£') + q.total;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_();
    const clash = sh.getDataRange().getValues().slice(1).some(r => String(r[12]).toLowerCase() === 'confirmed' && cell_(r[1]) === b.date &&
      start < toM_(cell_(r[2])) + (toM_(cell_(r[3])) - toM_(cell_(r[2])) + 1440) % 1440 && end > toM_(cell_(r[2])));
    if (clash) return out_({ok: false, error: 'JK is already booked then. Please pick another time or date.'});
    sh.appendRow([new Date(), b.date, b.time, hm_(end), svc.name, q.lines.map(l => l[0] + ' £' + l[1]).join('; '), total, safe_(name), "'" + phone, safe_(email), safe_(place), safe_(notes), 'Requested']);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }

  const when = Utilities.formatDate(new Date(b.date + 'T12:00:00'), 'Europe/London', 'EEEE d MMMM yyyy') + ' at ' + b.time;
  const rows = [['When', when], ['Where', place]].concat(q.lines.map(l => [l[0], '£' + l[1]]), [['Total', total]]);
  const send = (to, replyTo, subject, title, r, foot) => { try { MailApp.sendEmail({to: to, name: CONFIG.SHOP_NAME, replyTo: replyTo, subject: subject, htmlBody: mail_(title, r, foot)}); } catch (x) {} };
  send(email, CONFIG.OWNER_EMAIL, 'Booking request: ' + when, 'We have your request, ' + name.split(' ')[0], rows, 'This is a request. Your booking is set once JK confirms it. Reply to this email to change anything.');
  send(CONFIG.OWNER_EMAIL, email, 'New request: ' + name + ', ' + when, 'New booking request', [['Name', name], ['Phone', phone], ['Email', email]].concat(rows, [['Notes', notes || 'None']]), 'Reply to this email to answer the customer. Type Confirmed in the Status column of the sheet to hold the time.');
  return out_({ok: true});
}

function mail_(title, rows, foot) {
  return '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #d5dbe3;border-radius:6px;overflow:hidden"><div style="background:#05070b;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold;font-style:italic">SHOTSBYJK</div><div style="padding:24px"><h2 style="margin:0 0 14px;font-size:20px">' + esc_(title) + '</h2><table style="width:100%;border-collapse:collapse;font-size:15px">' +
    rows.map(r => '<tr><td style="padding:7px 12px 7px 0;color:#5b6675;vertical-align:top">' + esc_(r[0]) + '</td><td style="padding:7px 0;font-weight:bold;text-align:right">' + esc_(r[1]) + '</td></tr>').join('') +
    '</table><p style="color:#5b6675;font-size:14px;margin:18px 0 0">' + esc_(foot) + '</p></div></div>';
}

// Run once from the editor to create the sheet tab and allow email sending.
function setup() { sheet_(); MailApp.getRemainingDailyQuota(); }
