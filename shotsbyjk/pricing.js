/* ShotsByJK prices, taken from the price list. Change a price here and it changes everywhere on the site. */
const JK = {
  instagram: 'https://www.instagram.com/shotsbyjkk/',
  tiktok: 'https://www.tiktok.com/@shotsbyjkk',
  bookingApi: '', // web address of the booking script (booking/Code.gs). Empty = bookings are not sent anywhere yet.

  // "The work": one tab per service. Photos are img/w/<id>-01.webp upwards (small copies in img/t/).
  work: [
    {id: 'player',    tab: 'Individual player',     title: 'Individual player match', count: 2, book: 'player', about: 'One player, photographed through the match.'},
    {id: 'team',      tab: 'Full team',             title: 'Full team match',         count: 8, book: 'team', about: 'The whole team, photographed through the match.'},
    {id: 'event',     tab: 'Events',                title: 'Events',                  count: 10, book: 'event'},
    {id: 'lifestyle', tab: 'Birthdays & lifestyle', title: 'Birthdays & lifestyle',   count: 10, book: 'birthday'},
    {id: 'training',  tab: 'Training',              title: 'Training',                count: 10, book: 'training'}
  ],
  // Video: the film plays in its own tile when touched (preview = the short silent loop shown before that).
  // To swap in a new file, replace clips/midday-motion.mp4. The cover picture is img/t/film-01.webp.
  film: {id: 'film', tab: 'Video', title: 'Midday Motion x Mash Fest', count: 1, book: 'video', about: 'Professional video coverage, selected and trimmed clips.', src: 'clips/midday-motion.mp4', preview: 'clips/midday-motion-preview.mp4'},
  lens: ['team-01', 'event-01', 'lifestyle-06', 'training-01', 'event-02', 'lifestyle-02'], // photos seen through the lens on the first screen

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
