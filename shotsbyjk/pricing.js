/* ShotsByJK prices, taken from the price list. Change a price here and it changes everywhere on the site. */
const JK = {
  instagram: 'https://www.instagram.com/shotsbyjkk/',
  tiktok: 'https://www.tiktok.com/@shotsbyjkk',
  bookingApi: '', // web address of the booking script (booking/Code.gs). Empty = bookings are not sent anywhere yet.

  // "The work", one block per kind of shoot. Photos are img/w/<id>-01.webp upwards (small copies in img/t/).
  work: [
    {id: 'match',     title: 'Matches',              count: 18, book: ['player', 'team'], short: ['Individual player', 'Full team']},
    {id: 'event',     title: 'Events',               count: 18, book: ['event']},
    {id: 'lifestyle', title: 'Birthdays & lifestyle', count: 29, book: ['birthday']},
    {id: 'training',  title: 'Training',             count: 11, book: ['training']}
  ],
  // Videos: either our own file (src + loop + poster) or a TikTok video id
  videos: [
    {title: 'Midday Motion x Mash Fest', tiktok: '7703272366939540759', poster: 'img/t/event-11.webp'},
    {title: 'Match day shoutouts', src: 'clips/shoutouts.mp4', loop: 'clips/shoutouts-loop.mp4', poster: 'clips/shoutouts.webp'},
    {title: 'BKS Events party', tiktok: '7656103684237053206', poster: 'img/t/event-08.webp'},
    {title: 'A day behind the lens', src: 'clips/day.mp4', loop: 'clips/day-loop.mp4', poster: 'clips/day.webp'}
  ],
  lens: ['match-01', 'event-01', 'lifestyle-06', 'training-01', 'event-02', 'lifestyle-02'], // photos seen through the lens on the first screen

  services: [
    {id: 'birthday',  type: 'photo', name: 'Birthday & lifestyle photography', price: 45,  unit: 'per session'},
    {id: 'training',  type: 'photo', name: 'Sports training photography',      price: 45,  unit: 'per hour', hourly: true},
    {id: 'player',    type: 'photo', name: 'Individual player match photography', price: 50, unit: 'per match'},
    {id: 'team',      type: 'photo', name: 'Full team match photography',      price: 110, unit: 'per match'},
    {id: 'event',     type: 'photo', name: 'Event photography',                price: 50,  unit: 'per hour', hourly: true},
    {id: 'video',     type: 'video', name: 'Standard videography',             price: 50,  unit: 'per hour', hourly: true}
  ],
  reels: [0, 40, 70, 95], // price for 0, 1, 2 and 3 edited reels
  extra: {photoHour: 50, videoHour: 50, reel: 40, express: 30}
};

// Works out a booking: returns {lines: [[label, pounds]], total, from}
function jkQuote(b) {
  const s = JK.services.find(x => x.id === b.service);
  if (!s) return {lines: [], total: 0, from: false};
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const plural = (k, w) => k + ' ' + w + (k === 1 ? '' : 's');
  const lines = [], hours = Math.max(1, n(b.hours, 12));
  lines.push([s.name + (s.hourly ? ', ' + plural(hours, 'hour') : ''), s.price * (s.hourly ? hours : 1)]);
  const extra = s.hourly ? 0 : n(b.extraHours, 8);
  if (extra) lines.push([plural(extra, 'additional photography hour'), extra * JK.extra.photoHour]);
  const video = s.type === 'video' ? 0 : n(b.videoHours, 12);
  if (video) lines.push([plural(video, 'videography hour'), video * JK.extra.videoHour]);
  const reels = s.type === 'video' || video ? n(b.reels, 8) : 0;
  if (reels) lines.push([plural(reels, 'edited reel'), reels <= 3 ? JK.reels[reels] : JK.reels[3] + (reels - 3) * JK.extra.reel]);
  if (b.express) lines.push(['Express editing, from', JK.extra.express]);
  return {lines, total: lines.reduce((t, l) => t + l[1], 0), from: !!b.express};
}
if (typeof module !== 'undefined') module.exports = {JK, jkQuote};
