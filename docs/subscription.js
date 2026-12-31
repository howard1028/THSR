// Shared between the static planner and the Pages build.
const subscriptions = (() => {
  const base = 'https://howard1028.github.io/THSR/';
  const presetTimes = ['09:00', '20:00'];
  const profiles = ['0', ...[1, 2, 3, 7, 14].flatMap(days =>
    presetTimes.map(time => days + '-' + time.replace(':', '')))];
  const issuePrefix = 'THSR calendar: ';
  function key(day, car, days, time) {
    const kind = car === 'free' || car === 'peak' ? car : 'reserved';
    const profile = days === 0 ? '0' : days + '-' + time.replace(':', '');
    return kind + '/' + day + '/' + profile;
  }
  function parseKey(value) {
    const match = /^(reserved|free|peak)\/([2-9]\d{3}-\d\d-\d\d)\/(0|([1-9]\d{0,2})-([01]\d|2[0-3])([0-5]\d))$/.exec(value);
    if (!match) return null;
    const [,kind,day,profile,days,hour,minute] = match;
    const date = Date.parse(day);
    if (Number(days) > 365 || !Number.isFinite(date) || new Date(date).toISOString().slice(0,10) !== day) return null;
    return {kind,day,profile,days:Number(days || 0),time:days ? hour + ':' + minute : ''};
  }
  function urls(value) {
    if (!parseKey(value)) throw Error('Invalid calendar request');
    const https = base + 'cal/' + value + '.ics';
    const request = new URL('https://github.com/howard1028/THSR/issues/new');
    request.searchParams.set('title', issuePrefix + value);
    request.searchParams.set('body','請建立此開賣提醒的公開訂閱檔。日期、購票類別及提醒時間記錄於標題。');
    return {https, webcal:https.replace('https:', 'webcal:'), request:request.href};
  }
  function available(value, manifest) {
    const parsed = parseKey(value);
    if (!parsed || !manifest) return false;
    if (manifest.custom.includes(value)) return true;
    return parsed.day >= manifest.first && parsed.day <= manifest.last
      && (parsed.kind !== 'peak' || manifest.peakDates.includes(parsed.day))
      && manifest.profiles.includes(parsed.profile);
  }
  return {base,profiles,issuePrefix,key,parseKey,urls,available};
})();
if (typeof module !== 'undefined') module.exports = subscriptions;
