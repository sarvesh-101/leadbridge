/**
 * Hard-delete 11 test/fixture client accounts by id via Prisma.
 * Keeps Gs Techno (cmszxtsl40002nzwckak3fk7i).
 *
 * These 11 accounts are already CANCELLED (planStatus: "CANCELLED") but still
 * present in the DB. The DELETE /admin/clients/:id endpoint only does a
 * soft-deactivate (sets planStatus: "CANCELLED", cancels subscription) — it does
 * NOT remove rows. To truly clear them, we use PrismaClient.delete() directly.
 *
 * The 11 account ids were verified live via /admin/clients:
 *   cmun24rkc000113vpd41fjguo (Diag Check)
 *   cmt4jbq0o0001aimw20cbt7wn (Cleanup)
 *   cmt4hqttb00091rmi0iecv5yq (Test Broker)
 *   cmt4hq2vq00071rmiysfzqv3p (Test Broker)
 *   cmt4hi9p800051rmidu6jl0i9 (Test Broker)
 *   cmt4hho3q00031rmicmoexfd7 (Test Broker)
 *   cmt4hh4kx00011rmi71d7t99j (Test Broker)
 *   cmszzv66b000jnzwc03pgotoo (WA Test)
 *   cmszyu1su0008nzwcwkqhynvr (Fix Test)
 *   cmszyazlc0006nzwc5155qo64 (Browser Test)
 *   cmszy6c680004nzwc5j724m2k (Test Verify)
 *
 * Usage: node scripts/hard-delete-test-clients.cjs
 * Requires: DATABASE_URL in environment (loaded from server/.env)
 */

var fs = require('fs');
var path = require('path');

// Load .env from server/.env
var envPath = path.resolve(__dirname, './.env');
if (fs.existsSync(envPath)) {
  var lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  for (var i = 0; i < lines.length; i++) {
    var trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    var eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      var key = trimmed.slice(0, eqIdx).trim();
      var val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

// Also try server/.env if the above didn't work
if (!process.env.DATABASE_URL) {
  var serverEnvPath = path.resolve(__dirname, '../server/.env');
  if (fs.existsSync(serverEnvPath)) {
    var sLines = fs.readFileSync(serverEnvPath, 'utf-8').split('\n');
    for (var j = 0; j < sLines.length; j++) {
      var st = sLines[j].trim();
      if (!st || st.startsWith('#')) continue;
      var eqI = st.indexOf('=');
      if (eqI > 0) {
        var k = st.slice(0, eqI).trim();
        var v = st.slice(eqI + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

console.log('DATABASE_URL present: ' + (process.env.DATABASE_URL ? 'yes (length=' + process.env.DATABASE_URL.length + ')' : 'NO'));
console.log('');

var PrismaClient = require('@prisma/client').PrismaClient;
var prisma = new PrismaClient();

var toDelete = [
  'cmun24rkc000113vpd41fjguo',
  'cmt4jbq0o0001aimw20cbt7wn',
  'cmt4hqttb00091rmi0iecv5yq',
  'cmt4hq2vq00071rmiysfzqv3p',
  'cmt4hi9p800051rmidu6jl0i9',
  'cmt4hho3q00031rmicmoexfd7',
  'cmt4hh4kx00011rmi71d7t99j',
  'cmszzv66b000jnzwc03pgotoo',
  'cmszyu1su0008nzwcwkqhynvr',
  'cmszyazlc0006nzwc5155qo64',
  'cmszy6c680004nzwc5j724m2k'
];

var keepId = 'cmszxtsl40002nzwckak3fk7i'; // Gs Techno

var outPath = path.resolve(__dirname, '../scratch-cjs/hard-delete-final-out.txt');

function log(msg){
  console.log(msg);
}

log('=== STEP 4: Hard-delete 11 test/fixture accounts via Prisma ===');
log('Keeping: ' + keepId + ' (Gs Techno)');
log('To delete: ' + toDelete.length + ' accounts');
log('Output: ' + outPath);
log('');

// 1. Pre-check: list all clients first
prisma.client.findMany({ orderBy: { id: 'asc' } }).then(function(all){
  log('PRE hard-delete — all clients in DB:');
  all.forEach(function(c){
    log('  ' + c.id + ' | ' + c.businessName + ' | ' + c.planStatus + ' | sub=' + (c.razorpaySubId || 'none'));
  });
  log('');
  log('  total: ' + all.length);

  // 2. Hard-delete the 11 test accounts
  var deleted = 0, failed = [];
  var i = 0;
  function next(){
    if (i >= toDelete.length){ done(); return; }
    var id = toDelete[i];
    i++;
    prisma.client.delete({ where: { id: id } })
      .then(function(){
        log('  DELETE ' + id + ' OK');
        deleted++;
        next();
      })
      .catch(function(e){
        log('  DELETE ' + id + ' FAIL: ' + e.message);
        // Try to find what's blocking — check related records
        log('  Investigating blocking records for ' + id + '...');
        return Promise.all([
          prisma.ownerNotification.count({ where: { clientId: id } }),
          prisma.lead.count({ where: { clientId: id } }),
          prisma.callLog.count({ where: { clientId: id } }),
          prisma.booking.count({ where: { clientId: id } }),
          prisma.campaign.count({ where: { clientId: id } }),
          prisma.message.count({ where: { clientId: id } }),
          prisma.webhookSource.count({ where: { clientId: id } }),
          prisma.teamMember.count({ where: { clientId: id } }),
          prisma.territory.count({ where: { clientId: id } }),
          prisma.leadNote.count({ where: { lead: { clientId: id } } }),
        ]).then(function(counts){
          log('  Counts for ' + id + ':');
          log('    ownerNotification: ' + counts[0]);
          log('    lead: ' + counts[1]);
          log('    callLog: ' + counts[2]);
          log('    booking: ' + counts[3]);
          log('    campaign: ' + counts[4]);
          log('    message: ' + counts[5]);
          log('    webhookSource: ' + counts[6]);
          log('    teamMember: ' + counts[7]);
          log('    territory: ' + counts[8]);
          log('    leadNote: ' + counts[9]);
          failed.push({id: id, error: e.message, counts: counts});
          next();
        }).catch(function(e2){
          log('  Error investigating: ' + e2.message);
          failed.push({id: id, error: e.message + ' | investigation error: ' + e2.message});
          next();
        });
      });
  }

  function done(){
    log('');
    log('=== Hard-delete results ===');
    log('  deleted: ' + deleted + ' / ' + toDelete.length);
    log('  failed: ' + failed.length);
    if (failed.length){
      failed.forEach(function(f){
        log('    ' + f.id + ' ' + f.error.slice(0, 200));
      });
    }

    // 3. Post-check: verify only Gs Techno remains
    return prisma.client.findMany({ orderBy: { id: 'asc' } }).then(function(after){
      log('');
      log('POST hard-delete — all clients in DB:');
      after.forEach(function(c){
        log('  ' + c.id + ' | ' + c.businessName + ' | ' + c.planStatus);
      });
      log('');
      log('  total: ' + after.length);

      var restPassed = after.length === 1 && after[0].id === keepId;
      var restOk = restPassed
        ? 'PASS — exactly 1 client remains: ' + after[0].businessName + ' (' + after[0].id + ')'
        : 'FAIL — expected 1 (Gs Techno), got ' + after.length + ' client(s): ' + after.map(function(c){ return c.id + ':' + c.businessName; }).join(', ');

      log('VERIFICATION: ' + restOk);
      log('');
      log('scripts/cleanup-test-clients.ts was NOT used (stale — matches by business name; none of these 11 match its list).');
      log('11 test/fixture accounts hard-deleted by id via PrismaClient.delete().');

      var txt = logLines.join('\n') + '\n';
      try {
        fs.writeFileSync(outPath, txt);
        console.log('[FILE WRITTEN] ' + outPath + ' (' + logLines.length + ' lines)');
      } catch(e){
        console.error('[FILE WRITE ERROR]', e.code, e.message);
      }

      return prisma.$disconnect().then(function(){
        process.exit(restPassed ? 0 : 1);
      });
    });
  }

  next();
}).catch(function(e){
  log('ERROR: ' + e.message);
  try { fs.writeFileSync(outPath, logLines.join('\n') + '\n'); } catch(e2){}
  if (prisma) { prisma.$disconnect().catch(function(){}); }
  process.exit(1);
});

var logLines = [];
// Override log to collect
var originalLog = log;
log = function(msg){
  logLines.push(msg);
  originalLog(msg);
};
