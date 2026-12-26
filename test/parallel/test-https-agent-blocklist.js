'use strict';

const common = require('../common');

if (!common.hasCrypto)
  common.skip('missing crypto');

const assert = require('assert');
const https = require('https');
const net = require('net');

const blockList = new net.BlockList();
blockList.addAddress(common.localhostIPv4);

function lookup(_hostname, options, callback) {
  if (options?.all) {
    callback(null, [{ address: common.localhostIPv4, family: 4 }]);
  } else {
    callback(null, common.localhostIPv4, 4);
  }
}

// https.Agent must honor blockList the same way http.Agent does.
{
  const agent = new https.Agent({
    blockList,
    lookup,
    rejectUnauthorized: false,
  });

  const req = https.get({
    host: 'example.com',
    port: 9999,
    agent,
  }, common.mustNotCall());

  req.on('error', common.mustCall((err) => {
    assert.strictEqual(err.code, 'ERR_IP_BLOCKED');
    agent.destroy();
  }));
}

// Per-request blockList via agent options merge path.
{
  const agent = new https.Agent({
    lookup,
    rejectUnauthorized: false,
  });

  const req = https.get({
    host: 'example.com',
    port: 9999,
    agent,
    blockList,
  }, common.mustNotCall());

  req.on('error', common.mustCall((err) => {
    assert.strictEqual(err.code, 'ERR_IP_BLOCKED');
    agent.destroy();
  }));
}
