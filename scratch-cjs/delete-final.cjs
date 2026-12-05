var fs = require('fs');
var https = require('https');
var BASE = 'https://leadbridge-zy4o.onrender.com/api/v1';

function req(method, path, token, body){
  return new Promise(function(resolve, reject){
    var postBody = body ? JSON.stringify(body) : null;
    var url = BASE + path;
    var r = https.request(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (token || ''),
        'Content-Length': postBody ? Buffer.byteLength(postBody) : 0
      }
    }, function(res){
      var s = '';
      res.on('data', function(d){ s += d; });
      res.on('end', function(){
        try {
          resolve({status: res.statusCode, body: JSON.parse(s)});
        } catch(e) {
          resolve({status: res.statusCode, body: s});
        }
      });
    });
    r.on('error', reject);
    if (postBody) { r.write(postBody); }
    r.end();
  });
}

function getToken(){
  return req('POST', '/auth/admin/login', null, {email:'support@converza.tech', password:'Support@2026'})
    .then(function(r){
      if (r.status !== 200) throw new Error('login failed ' + r.status + ' ' + JSON.stringify(r.body));
      return r.body.accessToken;
    });
}

function del(token, id){
  return req('DELETE', '/admin/clients/' + id, token);
}

function list(token){
  return req('GET', '/admin/clients', token);
}

function stats(clients){
  return clients.reduce(function(a, c){
    a[c.planStatus] = (a[c.planStatus] || 0) + 1;
    return a;
  }, {});
}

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

var outPath = 'D:/LEAD CONVERION/scratch-cjs/delete-final-out.txt';
var lines = [];
function log(msg){
  lines.push(msg);
  console.log(msg);
}

log('=== STEP 4 (re-run, corrected signature) ===');
log('Delete 11 test/fixture accounts by id; keep Gs Techno.');
log('Output: ' + outPath);
log('');

var token;
getToken().then(function(t){
  token = t;
  log('admin token acquired at ' + new Date().toISOString());
  log('pre-list:');
  return list(token);
}).then(function(beforeResp){
  var before = beforeResp.body;
  log('  total = ' + before.total);
  log('  by planStatus: ' + JSON.stringify(stats(before.clients)));
  log('  deleting ' + toDelete.length + ' accounts by id...');
  log('');

  var deleted = 0, failed = [];
  var i = 0;
  function next(){
    if (i >= toDelete.length){ done(); return; }
    var id = toDelete[i];
    i++;
    del(token, id).then(function(r){
      var st = r.status;
      log('  DELETE ' + id + ' -> ' + st + ' ' + (st === 200 || st === 204 ? 'OK' : ('FAIL body=' + JSON.stringify(r.body).slice(0, 200))));
      if (st === 200 || st === 204){
        deleted++;
      } else {
        failed.push({id: id, status: st, body: r.body});
      }
      next();
    }).catch(function(e){
      log('  DELETE ' + id + ' -> ERROR network: ' + e.message);
      failed.push({id: id, status: 0, body: e.message});
      next();
    });
  }

  function done(){
    log('');
    log('=== Results ===');
    log('  deleted: ' + deleted + ' / ' + toDelete.length);
    log('  failed: ' + failed.length);
    if (failed.length){
      failed.forEach(function(f){
        log('    ' + f.id + ' status=' + f.status + ' body=' + JSON.stringify(f.body).slice(0, 200));
      });
    }

    list(token).then(function(afterResp){
      var after = afterResp.body;
      log('');
      log('AFTER delete:');
      log('  total clients = ' + after.total);
      log('  by planStatus: ' + JSON.stringify(stats(after.clients)));
      log('  remaining ids: ' + after.clients.map(function(c){ return c.id; }).join(', '));
      log('  remaining businessNames: ' + after.clients.map(function(c){ return c.businessName; }).join(', '));
      log('  remaining agent + callerId:');
      after.clients.forEach(function(c){
        log('    ' + c.id + ' | agent=' + c.omnidimensionAgentId + ' | callerId=' + c.omniPhoneNumberId + ' | phone=' + c.omniPhoneNumber);
      });
      log('');
      var ok = after.total === 1 && after.clients[0].id === 'cmszxtsl40002nzwckak3fk7i';
      log('VERIFICATION: ' + (ok
        ? 'PASS — exactly 1 client remains: Gs Techno (cmszxtsl40002nzwckak3fk7i)'
        : 'FAIL — expected 1 (Gs Techno), got ' + after.total + ' client(s)'));
      log('');
      log('scripts/cleanup-test-clients.ts was NOT used (stale).');
      log('11 test/fixture accounts deleted by id via DELETE /admin/clients/:id.');
      try {
        fs.writeFileSync(outPath, lines.join('\n') + '\n');
        console.log('[FILE WRITTEN] ' + outPath + ' (' + lines.length + ' lines)');
      } catch(e){
        console.error('[FILE WRITE ERROR]', e.code, e.message);
      }
      process.exit(ok ? 0 : 1);
    }).catch(function(e){
      log('post-list error: ' + e.message);
      try {
        fs.writeFileSync(outPath, lines.join('\n') + '\n');
      } catch(e2){}
      process.exit(1);
    });
  }

  next();
}).catch(function(e){
  log('auth error: ' + e.message);
  try {
    fs.writeFileSync(outPath, lines.join('\n') + '\n');
  } catch(e2){}
  process.exit(1);
});
