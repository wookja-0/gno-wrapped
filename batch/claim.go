package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"math/bits"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

// Claims: a season's personas, achievements and card numbers folded into one Merkle root, which the yearbook realm
// (gno/r/wrapped/v3) keeps on chain. An address signs the yearbook with its leaf and proof; the realm
// rebuilds the leaf from the caller's address, so no one can sign with another address's recap.
// The tree is Tendermint's simple Merkle tree, the one Gno's crypto/merkle verifies:
// leaf = sha256(0x00 | leaf), node = sha256(0x01 | left | right), split at the largest power of two
// below the size.

// claimEntry is one address's part of a snapshot, served by the API as GET /v1/{season}/{address}/claim.
// Persona, Achievements, Stats, Index, Total and Proof are Sign's arguments as they are.
type claimEntry struct {
	Season       string `json:"season"`
	Root         string `json:"root"`
	DataAsOf     string `json:"dataAsOf"`
	Persona      string `json:"persona"`
	Achievements string `json:"achievements"` // sorted ids, comma-joined
	Stats        string `json:"stats"`        // the card's numbers; see claimStats
	Index        int    `json:"index"`
	Total        int    `json:"total"`
	Proof        string `json:"proof"` // sibling hashes, hex, nearest first
}

// claim snapshots the built recaps (out/<season>/<xx>.json) into a tree: out/<season>/claim/<xx>.json
// holds each address's claimEntry and out/<season>/claim/root.json the root. The build never writes
// claim/, so a snapshot stays until the next `wrapped claim`; post its root with the realm's SetRoot,
// or no proof from it will verify. It needs the data directory to itself, so that every recap is of the
// same block; root.json names that block, up to which `wrapped root` rebuilds the same root.
func claim(c config) error {
	dir := filepath.Join(c.DataDir, "out", season.ID)
	shards, err := filepath.Glob(filepath.Join(dir, "??.json"))
	if err != nil {
		return err
	}
	recaps := map[string]wrapped{}
	for _, path := range shards {
		b, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		var m map[string]wrapped
		if err := json.Unmarshal(b, &m); err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
		for addr, r := range m {
			recaps[addr] = r
		}
	}
	if len(recaps) == 0 {
		return fmt.Errorf("no recaps in %s: run `wrapped build` first", dir)
	}

	addrs := make([]string, 0, len(recaps))
	for addr := range recaps {
		addrs = append(addrs, addr)
	}
	sort.Strings(addrs)
	leaves := make([][]byte, len(addrs))
	ids := make([][]string, len(addrs))
	asOf := ""
	for i, addr := range addrs {
		r := recaps[addr]
		for _, a := range r.Achievements {
			ids[i] = append(ids[i], a.ID)
		}
		sort.Strings(ids[i])
		leaves[i] = claimLeaf(season.ID, addr, r.Persona.ID, ids[i], claimStats(r))
		asOf = max(asOf, r.DataAsOf)
	}
	root, proofs := merkleTree(leaves)
	rootHex := hex.EncodeToString(root)
	var meta struct{ FetchedToHeight int }
	b, err := os.ReadFile(filepath.Join(dir, "meta.json"))
	if err != nil {
		return err
	}
	if err := json.Unmarshal(b, &meta); err != nil {
		return fmt.Errorf("meta.json: %w", err)
	}
	shares, err := claimShares(filepath.Join(dir, "personas.json"))
	if err != nil {
		return err
	}

	out := map[string]map[string]claimEntry{}
	for i, addr := range addrs {
		key := shardKey(addr)
		if out[key] == nil {
			out[key] = map[string]claimEntry{}
		}
		var proof strings.Builder
		for _, h := range proofs[i] {
			proof.WriteString(hex.EncodeToString(h))
		}
		out[key][addr] = claimEntry{
			Season: season.ID, Root: rootHex, DataAsOf: asOf, Persona: recaps[addr].Persona.ID,
			Achievements: strings.Join(ids[i], ","), Stats: claimStats(recaps[addr]), Index: i, Total: len(addrs), Proof: proof.String(),
		}
	}
	claimDir := filepath.Join(dir, "claim")
	if err := os.MkdirAll(claimDir, 0o755); err != nil {
		return err
	}
	for key, m := range out {
		b, _ := json.Marshal(m)
		if err := writeFileAtomic(filepath.Join(claimDir, key+".json"), b); err != nil {
			return err
		}
	}
	b, _ = json.MarshalIndent(map[string]any{"season": season.ID, "root": rootHex, "dataAsOf": asOf, "block": meta.FetchedToHeight, "shares": shares, "total": len(addrs)}, "", "  ")
	if err := writeFileAtomic(filepath.Join(claimDir, "root.json"), b); err != nil {
		return err
	}
	log.Printf("claim: root %s over %d addresses, data as of %s; mainnet block %d; post it with SetRoot(%q, root, %q, %d, %q, final)", rootHex, len(addrs), asOf, meta.FetchedToHeight, season.ID, asOf, meta.FetchedToHeight, shares)
	return nil
}

// checkRoot rebuilds the season from mainnet up to a block in a directory of its own, and logs its
// root (see claim): the one SetRoot posted with that block, if it was honest.
func checkRoot(ctx context.Context, c config, args []string) error {
	if len(args) != 1 {
		return fmt.Errorf("usage: wrapped root <block>")
	}
	n, err := strconv.Atoi(args[0])
	if err != nil || n < 1 {
		return fmt.Errorf("not a block: %q", args[0])
	}
	dir, err := os.MkdirTemp("", "wrapped-root-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	c.DataDir, c.UntilBlock = dir, n
	if err := fetch(ctx, c); err != nil {
		return err
	}
	if err := build(c); err != nil {
		return err
	}
	return claim(c)
}

// claimLeaf is what an address proves: "season|address|persona|ids|stats", achievement ids sorted and
// comma-joined. The realm builds the same bytes, so this format is part of its interface.
func claimLeaf(season, addr, persona string, achievements []string, stats string) []byte {
	ids := append([]string{}, achievements...)
	sort.Strings(ids)
	return []byte(strings.Join([]string{season, addr, persona, strings.Join(ids, ","), stats}, "|"))
}

// claimStats is the numbers on an address's card: "transactions,active days,mainnet day it arrived,top
// percent within its persona", the last 0 without a rank (as rankTopPct in web/src/lib/wrapped.ts).
func claimStats(w wrapped) string {
	top := 0
	if r := w.PersonaRank; r != nil && r.Of > 0 {
		top = max(1, (r.Rank*100+r.Of-1)/r.Of)
	}
	return fmt.Sprintf("%d,%d,%d,%d", w.TxCount, w.Calendar.ActiveDays, w.FirstTx.MainnetDay, top)
}

// claimShares reads each persona's and achievement's share of the season's addresses from
// personas.json, for the realm's rarities: "century=192,realm-hopper=445", in basis points.
func claimShares(path string) (string, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	var p struct {
		Addresses int
		Personas  []struct {
			ID    string
			Count int
		}
		Achievements map[string]int
	}
	if err := json.Unmarshal(b, &p); err != nil {
		return "", fmt.Errorf("%s: %w", path, err)
	}
	if p.Addresses == 0 {
		return "", fmt.Errorf("%s: no addresses", path)
	}
	var out []string
	add := func(id string, n int) {
		out = append(out, fmt.Sprintf("%s=%d", id, (n*10000+p.Addresses/2)/p.Addresses))
	}
	for _, x := range p.Personas {
		add(x.ID, x.Count)
	}
	for id, n := range p.Achievements {
		add(id, n)
	}
	sort.Strings(out)
	return strings.Join(out, ","), nil
}

// merkleTree returns the root and, for each leaf, its sibling hashes from the leaf up (nearest
// first), the order crypto/merkle's VerifySimpleProof takes them in.
func merkleTree(leaves [][]byte) (root []byte, proofs [][][]byte) {
	if len(leaves) == 0 {
		return nil, nil
	}
	proofs = make([][][]byte, len(leaves))
	var build func(lo, hi int) []byte
	build = func(lo, hi int) []byte {
		if hi-lo == 1 {
			return hashLeaf(leaves[lo])
		}
		mid := lo + splitPoint(hi-lo)
		left, right := build(lo, mid), build(mid, hi)
		for i := lo; i < mid; i++ {
			proofs[i] = append(proofs[i], right)
		}
		for i := mid; i < hi; i++ {
			proofs[i] = append(proofs[i], left)
		}
		return hashInner(left, right)
	}
	return build(0, len(leaves)), proofs
}

func hashLeaf(leaf []byte) []byte {
	s := sha256.Sum256(append([]byte{0x00}, leaf...))
	return s[:]
}

func hashInner(left, right []byte) []byte {
	s := sha256.Sum256(append(append([]byte{0x01}, left...), right...))
	return s[:]
}

// splitPoint: the largest power of two strictly below n (n ≥ 2).
func splitPoint(n int) int {
	k := 1 << (bits.Len(uint(n)) - 1)
	if k == n {
		k >>= 1
	}
	return k
}
