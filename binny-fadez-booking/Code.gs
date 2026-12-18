/**
 * Veralo Studio booking backend for Binny Fadez (Google Apps Script, free).
 * Saves each booking to a Google Sheet, stops double bookings, and emails a
 * confirmation to the customer and to the business. Reuse for another client:
 * copy the project, change CONFIG, HOURS and SERVICES, and make a new sheet.
 */
const CONFIG = {
  SHEET_ID: '1-WKjSs1E7f-NA8ofYjemOdO7SMpO7TJnwf0MogEbksU', // bookings spreadsheet
  BARBER_EMAIL: 'Binnyk110@gmail.com',      // business gets every booking here; customer replies go here
  SHOP_NAME: 'Binny Fadez',
  ADDRESS: '109 Cawdor Street, Farnworth, Bolton BL4 7HX',
  PHONE: '07440 709803',
  SITE: 'https://binnyfadez.com',
  SHEET: 'Bookings'
};
const HEAD = ['Booked at','Date','Time','Ends','Service','Price','Name','Phone','Email','Notes','Status'];
// Same opening hours as the website (null = closed), Sunday = 0
const HOURS = {1:['09:45','18:00'],2:null,3:['09:45','17:00'],4:['09:45','18:00'],5:['09:45','18:00'],6:['09:45','19:00'],0:['11:00','16:00']};
const SERVICES = {'Haircut & beard':[60,20],'Skin fade':[60,15],'Taper fade':[60,15],'Gents haircut':[45,12],'Kids haircut':[30,10],'Beard shape up':[15,10],'Wax and threading':[15,8]};

function sheet_() {
  const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  let sh = ss.getSheetByName(CONFIG.SHEET);
  if (!sh) { sh = ss.insertSheet(CONFIG.SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); sh.getRange(1,1,1,HEAD.length).setFontWeight('bold'); }
  return sh;
}
const toM = t => { const p = String(t).split(':'); return (+p[0])*60 + (+p[1]); };
const hm = m => ('0'+Math.floor(m/60)).slice(-2)+':'+('0'+(m%60)).slice(-2);
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const cell = v => v instanceof Date ? Utilities.formatDate(v, 'Europe/London', v.getFullYear() < 1900 ? 'HH:mm' : 'yyyy-MM-dd') : String(v);

// Busy times on a date: [[startMin, endMin], ...] (cancelled rows ignored)
function busy_(date) {
  const rows = sheet_().getDataRange().getValues().slice(1);
  return rows.filter(r => cell(r[1]) === date && String(r[10]).toLowerCase() !== 'cancelled')
             .map(r => [toM(cell(r[2])), toM(cell(r[3]))]);
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'busy' && /^\d{4}-\d{2}-\d{2}$/.test(e.parameter.date || '')) {
    return out({ ok: true, busy: busy_(e.parameter.date) });
  }
  return out({ ok: true });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out({ ok:false, error:'Bad request.' }); }
  const clean = (v, n) => String(v || '').replace(/[<>]/g, '').trim().slice(0, n);
  const name = clean(b.name, 60), phone = clean(b.phone, 20), email = clean(b.email, 80), notes = clean(b.notes, 300);
  const svc = SERVICES[b.service];
  if (!svc) return out({ ok:false, error:'Please choose a service.' });
  if (!name || phone.replace(/\D/g,'').length < 10 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return out({ ok:false, error:'Please fill in your name, mobile number and email.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !/^\d{2}:\d{2}$/.test(b.time || '')) return out({ ok:false, error:'Please pick a day and time.' });

  // Check the time is inside opening hours and not in the past
  const d = new Date(b.date + 'T12:00:00');
  const hrs = HOURS[d.getDay()];
  const start = toM(b.time), end = start + svc[0];
  if (!hrs || start < toM(hrs[0]) || end > toM(hrs[1])) return out({ ok:false, error:'Binny is not in at that time. Please pick another.' });
  const nowStr = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd HH:mm');
  if (b.date + ' ' + b.time <= nowStr) return out({ ok:false, error:'That time has passed. Please pick another.' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (busy_(b.date).some(x => start < x[1] && end > x[0])) return out({ ok:false, taken:true });
    sheet_().appendRow([new Date(), b.date, b.time, hm(end), b.service, '£' + svc[1], name, "'" + phone, email, notes, 'Booked']);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }

  const when = Utilities.formatDate(d, 'Europe/London', 'EEEE d MMMM') + ' at ' + nice_(b.time);
  try {
    MailApp.sendEmail({
      to: email,
      name: CONFIG.SHOP_NAME,
      replyTo: CONFIG.BARBER_EMAIL,
      subject: 'Booking confirmed: ' + b.service + ', ' + when,
      htmlBody: mail_('You\'re booked in, ' + name.split(' ')[0] + '!', [
        ['Service', b.service], ['When', when], ['Barber', 'Binny'], ['Price', '£' + svc[1] + ' (pay in the shop)'], ['Where', CONFIG.ADDRESS]
      ], 'Need to change or cancel? Call or text Binny on ' + CONFIG.PHONE + '.')
    });
  } catch (err) {}
  try {
    MailApp.sendEmail({
      to: CONFIG.BARBER_EMAIL,
      name: CONFIG.SHOP_NAME + ' bookings',
      replyTo: email,
      subject: 'New booking: ' + name + ', ' + b.service + ', ' + when,
      htmlBody: mail_('New booking', [
        ['Customer', name], ['Phone', phone], ['Email', email], ['Service', b.service + ' (£' + svc[1] + ')'], ['When', when + ' to ' + nice_(hm(end))], ['Notes', notes || 'None']
      ], 'All bookings are in your Bookings sheet. To cancel one, type Cancelled in its Status column so the time opens up again.')
    });
  } catch (err) {}
  return out({ ok: true });
}

function nice_(t) { let h = +t.split(':')[0], m = +t.split(':')[1]; const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (m ? ':' + ('0'+m).slice(-2) : '') + ap; }

function mail_(title, rows, foot) {
  return '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #ddd;border-radius:14px;overflow:hidden">' +
    '<div style="background:#0a0a0b;color:#fff;padding:22px 26px;font-size:20px;font-weight:bold;letter-spacing:1px">BINNY FADEZ</div>' +
    '<div style="padding:24px 26px"><h2 style="margin:0 0 16px;font-size:20px">' + title + '</h2><table style="width:100%;border-collapse:collapse;font-size:15px">' +
    rows.map(r => '<tr><td style="padding:8px 0;color:#777;width:110px;vertical-align:top">' + r[0] + '</td><td style="padding:8px 0;font-weight:bold">' + r[1] + '</td></tr>').join('') +
    '</table><p style="color:#555;font-size:14px;margin:18px 0 0">' + foot + '</p></div></div>';
}

// Run once from the editor to create the sheet and allow email sending.
function setup() { sheet_(); MailApp.getRemainingDailyQuota(); }
