// GET /api/version -> { release, releasedAt, newest:{id,type,date} } straight from Mojang's official version list (cached 10 min)
const { latestVersion } = require("../lib/wiki");
module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
  try { res.end(JSON.stringify(await latestVersion())); }
  catch { res.statusCode = 502; res.end('{"error":"version list unavailable"}'); }
};
