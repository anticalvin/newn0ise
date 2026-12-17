/* The files agents and hosts read: valid JSON, consistent with agent/config.json and the live tool list, nothing personal in them. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {AGENT_TOOLS} from '../design/mcp.mjs';
const j = f => JSON.parse(fs.readFileSync(f,'utf8'));
const cfg = j('agent/config.json');
test('server card, client config and openapi agree with agent/config.json', () => {
  assert.equal(j('.well-known/mcp.json').transport.url,cfg.mcpUrl); assert.equal(j('.well-known/mcp/server-card.json').transport.url,cfg.mcpUrl);
  assert.equal(j('mcp.json').mcpServers.n0ise.url,cfg.mcpUrl); assert.equal(j('agent/claude-plugin/n0ise/.mcp.json').mcpServers.n0ise.url,cfg.mcpUrl);
  const o = j('openapi.json'); assert.equal(o.servers[0].url,cfg.apiBase); assert.equal(o.openapi,'3.1.0');
  const ops = Object.values(o.paths).flatMap(p => Object.values(p).map(x => x.operationId)); assert.deepEqual(ops.sort(),['labSketch','listTools','model3d','studioApply']);
  assert.deepEqual(j('.well-known/mcp.json').tools.map(t => t.name),AGENT_TOOLS.map(t => t.name));
  assert.ok(j('.well-known/n0ise-tools.json').tools.length >= 30);
});
test('Claude plugin and marketplace are well formed', () => {
  const m = j('.claude-plugin/marketplace.json'), p = j('agent/claude-plugin/n0ise/.claude-plugin/plugin.json');
  assert.equal(m.plugins[0].name,p.name); assert.ok(fs.existsSync(m.plugins[0].source+'/.claude-plugin/plugin.json'));
  assert.match(fs.readFileSync('agent/claude-plugin/n0ise/commands/n0ise.md','utf8'),/^---\ndescription: /);
  assert.match(fs.readFileSync('agent/claude-plugin/n0ise/skills/n0ise-design/SKILL.md','utf8'),/^---\nname: n0ise-design\ndescription: /);
});
test('no personal details in anything published', () => {
  for (const f of ['.claude-plugin/marketplace.json','agent/claude-plugin/n0ise/.claude-plugin/plugin.json','agent/config.json','openapi.json','.well-known/mcp.json']) assert.doesNotMatch(fs.readFileSync(f,'utf8'),/@gmail|calvin|korkie|junokira/i,f);
});
