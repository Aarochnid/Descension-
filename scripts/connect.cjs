// The page may only talk to the letterbox for saves, if one is named in src/saves.js, and otherwise to nobody.
module.exports = source => {
  const url = (/^const SAVE_SERVICE = "([^"]*)"/m.exec(source) || [])[1]; if (url === undefined) throw new Error('src/saves.js does not name SAVE_SERVICE');
  if (!url) return '';   // default-src holds: nothing but the page itself
  let u; try { u = new URL(url); } catch (e) { throw new Error('SAVE_SERVICE is no address: ' + url); }
  if (u.protocol !== 'https:' || u.search || u.hash || u.username) throw new Error('SAVE_SERVICE must be a plain https address: ' + url);
  return ` connect-src 'self' data: ${u.origin};`;
};
