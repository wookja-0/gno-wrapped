import { describe, expect, it } from 'vitest';
import { messageLength, qevalString, signMsg, signOutcome, yearbookUrl, type Claim } from '../src/lib/yearbook';

const claim: Claim = {
  season: 's1', root: 'ab'.repeat(32), dataAsOf: '2026-12-10', persona: 'realm-hopper',
  achievements: 'century,streak', stats: '77,12,9,100', index: 7, total: 5052, proof: 'cd'.repeat(64),
};

describe('signMsg', () => {
  it("calls the realm's Sign with the claim as its arguments, in order", () => {
    const m = signMsg('g1caller', claim, 'hello');
    expect(m.type).toBe('/vm.m_call');
    expect(m.value).toMatchObject({ caller: 'g1caller', send: '', func: 'Sign' });
    expect(m.value.pkg_path).toMatch(/^gno\.land\/r\/nym-realmwrapped001\/wrapped\/v3$/);
    expect(m.value.args).toEqual(['s1', 'realm-hopper', 'century,streak', '77,12,9,100', '7', '5052', claim.proof, 'hello']);
  });
});

describe('signOutcome', () => {
  it.each([
    [{ status: 'success', type: 'TRANSACTION_SUCCESS' }, 'signed'],
    [{ status: 'failure', type: 'TRANSACTION_REJECTED' }, 'rejected'],
    [{ status: 'failure', type: 'WALLET_LOCKED' }, 'locked'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { log: 'panic: proof does not match the season root for this address' } }, 'not-on-chain'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { error: 'unknown season s1' } }, 'not-on-chain'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { log: 'insufficient funds to pay for fees' } }, 'no-funds'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED' }, 'failed'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { log: 'panic: out of gas in location: 5030' } }, 'failed'],
    [undefined, 'failed'],
    // the chain's RPC out of reach: distinct from a transaction the chain turned down
    [{ status: 'failure', type: 'TRANSACTION_FAILED', message: 'Failed to fetch' }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', message: 'NetworkError when attempting to fetch resource.' }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', message: 'Load failed' }, 'chain-down'],
    [{ status: 'failure', type: 'NETWORK_TIMEOUT' }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', message: 'Request timed out' }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { error: 'connect ECONNREFUSED 127.0.0.1:26657' } }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', message: 'Request failed with status code 502' }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { status: 503 } }, 'chain-down'],
    [{ status: 'failure', type: 'TRANSACTION_FAILED', message: '504 Gateway Timeout' }, 'chain-down'],
    // a chain answer that names its own cause still says what it is
    [{ status: 'failure', type: 'TRANSACTION_FAILED', data: { log: 'insufficient funds to pay for fees' } }, 'no-funds'],
  ])('%j → %s', (r, want) => {
    expect(signOutcome(r)).toBe(want);
  });
});

describe('qevalString', () => {
  it.each([
    ['("visitor" string)', 'visitor'],
    ['("" string)', ''],
    ['("say \\"hi\\"" string)', 'say "hi"'],
    ['(5 int)', ''],
    ['garbage', ''],
  ])('%s → %j', (s, want) => {
    expect(qevalString(s)).toBe(want);
  });
});

describe('messageLength', () => {
  it('counts characters as the realm does (runes, not UTF-16 units)', () => {
    expect(messageLength('가나다')).toBe(3);
    expect(messageLength('🎉ab')).toBe(3);
  });
});

describe('yearbookUrl', () => {
  it("links to the signature's page on gnoweb", () => {
    expect(yearbookUrl('s1', 'g1abc')).toMatch(/^https:\/\/[^/]+\/r\/nym-realmwrapped001\/wrapped\/v3:s1\/g1abc$/);
  });
});
